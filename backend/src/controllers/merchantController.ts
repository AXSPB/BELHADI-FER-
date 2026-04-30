import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { generateApiKey, generateApiSecret } from '../utils/crypto';

export async function getMerchantDashboard(req: Request, res: Response): Promise<void> {
  try {
    const merchant = await prisma.merchant.findFirst({ where: { userId: req.user!.userId } });
    if (!merchant) { sendError(res, 'Merchant not found', 404); return; }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [todayTotal, pendingTotal, confirmedTotal, totalVolume, recentTransactions] = await Promise.all([
      prisma.transaction.count({ where: { merchantId: merchant.id, createdAt: { gte: todayStart } } }),
      prisma.transaction.count({ where: { merchantId: merchant.id, status: 'PENDING' } }),
      prisma.transaction.count({ where: { merchantId: merchant.id, status: 'CONFIRMED' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { merchantId: merchant.id, status: 'CONFIRMED' } }),
      prisma.transaction.findMany({
        where: { merchantId: merchant.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { paymentMethod: { select: { name: true } }, agent: { select: { name: true } } },
      }),
    ]);

    sendSuccess(res, {
      merchant: { ...merchant, apiSecret: undefined },
      stats: { todayTotal, pendingTotal, confirmedTotal, totalVolume: totalVolume._sum.amount || 0 },
      recentTransactions,
    });
  } catch {
    sendError(res, 'Failed to fetch dashboard', 500);
  }
}

export async function getMerchantTransactions(req: Request, res: Response): Promise<void> {
  try {
    const merchant = await prisma.merchant.findFirst({ where: { userId: req.user!.userId } });
    if (!merchant) { sendError(res, 'Merchant not found', 404); return; }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const { status, from, to } = req.query;

    const where: Record<string, unknown> = { merchantId: merchant.id };
    if (status) where.status = status;
    if (from || to) {
      where.createdAt = {};
      if (from) (where.createdAt as Record<string, unknown>).gte = new Date(from as string);
      if (to) (where.createdAt as Record<string, unknown>).lte = new Date(to as string);
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        skip,
        take: limit,
        where,
        include: { paymentMethod: { select: { name: true, code: true } }, agent: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.transaction.count({ where }),
    ]);

    sendPaginated(res, transactions, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch transactions', 500);
  }
}

export async function regenerateApiKey(req: Request, res: Response): Promise<void> {
  try {
    const merchant = await prisma.merchant.findFirst({ where: { userId: req.user!.userId } });
    if (!merchant) { sendError(res, 'Merchant not found', 404); return; }

    const apiKey = generateApiKey();
    const apiSecret = generateApiSecret();

    await prisma.merchant.update({
      where: { id: merchant.id },
      data: { apiKey, apiSecret },
    });

    sendSuccess(res, { apiKey, apiSecret }, 'API credentials regenerated');
  } catch {
    sendError(res, 'Failed to regenerate API key', 500);
  }
}

export async function updateWebhook(req: Request, res: Response): Promise<void> {
  try {
    const merchant = await prisma.merchant.findFirst({ where: { userId: req.user!.userId } });
    if (!merchant) { sendError(res, 'Merchant not found', 404); return; }

    const { webhookUrl } = req.body;
    const updated = await prisma.merchant.update({
      where: { id: merchant.id },
      data: { webhookUrl },
    });

    sendSuccess(res, { webhookUrl: updated.webhookUrl }, 'Webhook updated');
  } catch {
    sendError(res, 'Failed to update webhook', 500);
  }
}

export async function getWebhookLogs(req: Request, res: Response): Promise<void> {
  try {
    const merchant = await prisma.merchant.findFirst({ where: { userId: req.user!.userId } });
    if (!merchant) { sendError(res, 'Merchant not found', 404); return; }

    const logs = await prisma.webhookLog.findMany({
      where: { merchantId: merchant.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    sendSuccess(res, logs);
  } catch {
    sendError(res, 'Failed to fetch webhook logs', 500);
  }
}
