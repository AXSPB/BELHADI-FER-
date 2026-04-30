import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { TransactionStatus } from '@prisma/client';

export async function getAgentDashboard(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({
      where: { userId: req.user!.userId },
      include: { wallets: { include: { paymentMethod: true } } },
    });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [pending, todayConfirmed, totalEarnings, balanceLogs] = await Promise.all([
      prisma.transaction.count({ where: { agentId: agent.id, status: TransactionStatus.PENDING } }),
      prisma.transaction.count({ where: { agentId: agent.id, status: TransactionStatus.CONFIRMED, confirmedAt: { gte: todayStart } } }),
      prisma.transaction.aggregate({ _sum: { agentEarning: true }, where: { agentId: agent.id, status: TransactionStatus.CONFIRMED } }),
      prisma.agentBalanceLog.findMany({
        where: { agentId: agent.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    sendSuccess(res, {
      agent,
      stats: {
        balance: agent.balance,
        pendingTransactions: pending,
        todayConfirmed,
        totalEarnings: totalEarnings._sum.agentEarning || 0,
      },
      balanceLogs,
    });
  } catch {
    sendError(res, 'Failed to fetch dashboard', 500);
  }
}

export async function getPendingTransactions(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({ where: { userId: req.user!.userId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        skip,
        take: limit,
        where: { agentId: agent.id, status: TransactionStatus.PENDING },
        include: { paymentMethod: true, agentWallet: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.transaction.count({ where: { agentId: agent.id, status: TransactionStatus.PENDING } }),
    ]);

    sendPaginated(res, transactions, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch pending transactions', 500);
  }
}

export async function getTransactionHistory(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({ where: { userId: req.user!.userId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const { status } = req.query;

    const where: Record<string, unknown> = { agentId: agent.id };
    if (status) where.status = status;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        skip,
        take: limit,
        where,
        include: { paymentMethod: true, merchant: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.transaction.count({ where }),
    ]);

    sendPaginated(res, transactions, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch transactions', 500);
  }
}

export async function addWallet(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({ where: { userId: req.user!.userId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const { paymentMethodId, accountNumber, accountName, instructions, dailyLimit } = req.body;

    const wallet = await prisma.agentWallet.create({
      data: {
        agentId: agent.id,
        paymentMethodId,
        accountNumber,
        accountName,
        instructions,
        dailyLimit: dailyLimit || 1000000,
      },
      include: { paymentMethod: true },
    });

    sendSuccess(res, wallet, 'Wallet added', 201);
  } catch {
    sendError(res, 'Failed to add wallet', 500);
  }
}

export async function updateWallet(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({ where: { userId: req.user!.userId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const { walletId } = req.params;
    const wallet = await prisma.agentWallet.findUnique({ where: { id: walletId } });

    if (!wallet || wallet.agentId !== agent.id) {
      sendError(res, 'Wallet not found', 404);
      return;
    }

    const updated = await prisma.agentWallet.update({
      where: { id: walletId },
      data: req.body,
      include: { paymentMethod: true },
    });

    sendSuccess(res, updated, 'Wallet updated');
  } catch {
    sendError(res, 'Failed to update wallet', 500);
  }
}

export async function setAvailability(req: Request, res: Response): Promise<void> {
  try {
    const agent = await prisma.agent.findFirst({ where: { userId: req.user!.userId } });
    if (!agent) { sendError(res, 'Agent not found', 404); return; }

    const { isAvailable } = req.body;
    const updated = await prisma.agent.update({
      where: { id: agent.id },
      data: { isAvailable },
    });

    sendSuccess(res, { isAvailable: updated.isAvailable }, 'Availability updated');
  } catch {
    sendError(res, 'Failed to update availability', 500);
  }
}
