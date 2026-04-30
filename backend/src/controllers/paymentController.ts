import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { routeToAgent, updateAgentBalance } from '../services/agentRouter';
import { calculateCommission } from '../services/commissionService';
import { sendWebhook } from '../services/webhookService';
import { sendSuccess, sendError } from '../utils/response';
import { generateOrderId } from '../utils/crypto';
import { config } from '../config';
import { TransactionStatus } from '@prisma/client';

export async function getAgentDetails(req: Request, res: Response): Promise<void> {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const { country, payment_method, amount } = req.query;

    if (!country || !payment_method || !amount) {
      sendError(res, 'country, payment_method, and amount are required');
      return;
    }

    const merchant = await prisma.merchant.findUnique({ where: { apiKey } });
    if (!merchant || merchant.status !== 'ACTIVE') {
      sendError(res, 'Invalid or inactive merchant', 403);
      return;
    }

    const amountNum = parseFloat(amount as string);
    if (isNaN(amountNum) || amountNum <= 0) {
      sendError(res, 'Invalid amount');
      return;
    }

    if (amountNum < merchant.minAmount.toNumber() || amountNum > merchant.maxAmount.toNumber()) {
      sendError(res, `Amount must be between ${merchant.minAmount} and ${merchant.maxAmount}`);
      return;
    }

    if (merchant.allowedCountries.length > 0 && !merchant.allowedCountries.includes(country as string)) {
      sendError(res, 'Country not allowed for this merchant');
      return;
    }

    const route = await routeToAgent({
      country: country as string,
      paymentMethodCode: payment_method as string,
      amount: amountNum,
      merchantId: merchant.id,
    });

    if (!route) {
      sendError(res, 'No available agents for this request. Please try again later.', 503);
      return;
    }

    sendSuccess(res, {
      agent_id: route.agentId,
      agent_name: route.agentName,
      wallet_id: route.walletId,
      account_number: route.accountNumber,
      account_name: route.accountName,
      payment_method: route.paymentMethodName,
      payment_method_code: route.paymentMethodCode,
      instructions: route.instructions,
      country: route.country,
      expires_in: config.transactionExpiryMinutes * 60,
    });
  } catch {
    sendError(res, 'Failed to get agent details', 500);
  }
}

export async function submitPayment(req: Request, res: Response): Promise<void> {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const { order_id, player_id, amount, agent_id, wallet_id, payment_method, country, screenshot_url } = req.body;

    if (!order_id || !player_id || !amount || !agent_id || !wallet_id) {
      sendError(res, 'Missing required fields');
      return;
    }

    const merchant = await prisma.merchant.findUnique({ where: { apiKey } });
    if (!merchant || merchant.status !== 'ACTIVE') {
      sendError(res, 'Invalid or inactive merchant', 403);
      return;
    }

    const existing = await prisma.transaction.findFirst({
      where: { externalOrderId: order_id, merchantId: merchant.id },
    });
    if (existing) {
      sendError(res, 'Duplicate order ID', 409);
      return;
    }

    const wallet = await prisma.agentWallet.findUnique({
      where: { id: wallet_id },
      include: { paymentMethod: true },
    });
    if (!wallet || wallet.agentId !== agent_id) {
      sendError(res, 'Invalid agent wallet', 400);
      return;
    }

    const amountNum = parseFloat(amount);
    const commission = await calculateCommission(
      amountNum,
      merchant.id,
      agent_id,
      country || wallet.paymentMethod.countryId,
      wallet.paymentMethod.code
    );

    const expiresAt = new Date(Date.now() + config.transactionExpiryMinutes * 60 * 1000);

    const transaction = await prisma.transaction.create({
      data: {
        orderId: generateOrderId(),
        externalOrderId: order_id,
        merchantId: merchant.id,
        agentId: agent_id,
        agentWalletId: wallet_id,
        paymentMethodId: wallet.paymentMethodId,
        playerId: player_id,
        amount: amountNum,
        currency: req.body.currency || 'DZD',
        commissionRate: commission.rate,
        commissionAmount: commission.commissionAmount,
        agentEarning: commission.agentEarning,
        netAmount: commission.netAmount,
        status: TransactionStatus.PENDING,
        country: country || wallet.paymentMethod.countryId,
        screenshotUrl: screenshot_url,
        expiresAt,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    sendSuccess(res, {
      transaction_id: transaction.id,
      order_id: transaction.orderId,
      status: transaction.status.toLowerCase(),
      expires_at: expiresAt.toISOString(),
    }, 'Payment submitted successfully', 201);
  } catch {
    sendError(res, 'Failed to submit payment', 500);
  }
}

export async function confirmTransaction(req: Request, res: Response): Promise<void> {
  try {
    const { transactionId } = req.params;
    const agentId = req.user!.userId;

    const agent = await prisma.agent.findFirst({ where: { userId: agentId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!transaction) { sendError(res, 'Transaction not found', 404); return; }
    if (transaction.agentId !== agent.id) { sendError(res, 'Unauthorized', 403); return; }
    if (transaction.status !== TransactionStatus.PENDING) {
      sendError(res, `Cannot confirm transaction in ${transaction.status} status`);
      return;
    }

    const amountNum = transaction.amount.toNumber();
    const deductAmount = amountNum - transaction.agentEarning.toNumber();

    await updateAgentBalance(agent.id, deductAmount, 'DEBIT', transaction.orderId, 'Payment confirmed');

    await prisma.agent.update({
      where: { id: agent.id },
      data: { totalEarned: { increment: transaction.agentEarning.toNumber() } },
    });

    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: TransactionStatus.CONFIRMED, confirmedAt: new Date() },
    });

    sendWebhook(transactionId).catch((err) => console.error('Webhook error:', err));

    sendSuccess(res, { status: 'confirmed' }, 'Transaction confirmed');
  } catch {
    sendError(res, 'Failed to confirm transaction', 500);
  }
}

export async function rejectTransaction(req: Request, res: Response): Promise<void> {
  try {
    const { transactionId } = req.params;
    const { reason } = req.body;
    const agentId = req.user!.userId;

    const agent = await prisma.agent.findFirst({ where: { userId: agentId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const transaction = await prisma.transaction.findUnique({ where: { id: transactionId } });
    if (!transaction) { sendError(res, 'Transaction not found', 404); return; }
    if (transaction.agentId !== agent.id) { sendError(res, 'Unauthorized', 403); return; }
    if (transaction.status !== TransactionStatus.PENDING) {
      sendError(res, `Cannot reject transaction in ${transaction.status} status`);
      return;
    }

    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: TransactionStatus.REJECTED, rejectedAt: new Date(), notes: reason },
    });

    sendWebhook(transactionId).catch((err) => console.error('Webhook error:', err));

    sendSuccess(res, { status: 'rejected' }, 'Transaction rejected');
  } catch {
    sendError(res, 'Failed to reject transaction', 500);
  }
}
