import axios from 'axios';
import { prisma } from './prisma';
import { generateHmacSignature } from '../utils/crypto';
import { logger } from '../utils/logger';
import { config } from '../config';

interface WebhookPayload {
  event: string;
  order_id: string;
  external_order_id?: string | null;
  player_id: string;
  amount: number;
  currency: string;
  status: string;
  timestamp: number;
}

export async function sendWebhook(transactionId: string): Promise<void> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { merchant: true },
  });

  if (!transaction || !transaction.merchant.webhookUrl) return;

  const payload: WebhookPayload = {
    event: 'payment.update',
    order_id: transaction.orderId,
    external_order_id: transaction.externalOrderId,
    player_id: transaction.playerId,
    amount: transaction.amount.toNumber(),
    currency: transaction.currency,
    status: transaction.status.toLowerCase(),
    timestamp: Date.now(),
  };

  const payloadStr = JSON.stringify(payload);
  const signature = generateHmacSignature(
    payloadStr,
    transaction.merchant.webhookSecret || transaction.merchant.apiSecret
  );

  let attempt = 0;
  let success = false;
  let lastError: string | undefined;
  let lastStatusCode: number | undefined;
  let lastResponse: unknown;

  while (attempt < config.webhook.maxRetries && !success) {
    attempt++;
    try {
      const response = await axios.post(transaction.merchant.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-LocalPay-Signature': signature,
          'X-LocalPay-Event': 'payment.update',
          'User-Agent': 'LocalPayHub/1.0',
        },
        timeout: config.webhook.timeoutMs,
      });

      lastStatusCode = response.status;
      lastResponse = response.data;
      success = response.status >= 200 && response.status < 300;

      if (!success && attempt < config.webhook.maxRetries) {
        await sleep(config.webhook.retryDelayMs * attempt);
      }
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < config.webhook.maxRetries) {
        await sleep(config.webhook.retryDelayMs * attempt);
      }
    }
  }

  await prisma.webhookLog.create({
    data: {
      merchantId: transaction.merchantId,
      transactionId,
      url: transaction.merchant.webhookUrl,
      payload,
      response: lastResponse as Record<string, unknown>,
      statusCode: lastStatusCode,
      success,
      attempt,
      error: lastError,
    },
  });

  await prisma.transaction.update({
    where: { id: transactionId },
    data: { webhookSent: success, webhookAttempts: attempt },
  });

  if (!success) {
    logger.error(`Webhook failed for transaction ${transactionId} after ${attempt} attempts`);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
