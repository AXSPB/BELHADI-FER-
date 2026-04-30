import { Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { createUser } from '../services/authService';
import { updateAgentBalance } from '../services/agentRouter';
import { generateApiKey, generateApiSecret } from '../utils/crypto';
import { UserRole, AgentStatus, MerchantStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

// ─── Dashboard Stats ───────────────────────────────────────────────────────────

export async function getDashboardStats(req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));

    const [
      totalMerchants,
      totalAgents,
      activeAgents,
      todayTransactions,
      pendingTransactions,
      totalVolume,
      totalRevenue,
    ] = await Promise.all([
      prisma.merchant.count({ where: { status: MerchantStatus.ACTIVE } }),
      prisma.agent.count(),
      prisma.agent.count({ where: { status: AgentStatus.ACTIVE } }),
      prisma.transaction.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.transaction.count({ where: { status: 'PENDING' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { status: 'CONFIRMED' } }),
      prisma.transaction.aggregate({ _sum: { commissionAmount: true }, where: { status: 'CONFIRMED' } }),
    ]);

    const last7days = await prisma.transaction.groupBy({
      by: ['createdAt'],
      _sum: { amount: true },
      _count: true,
      where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, status: 'CONFIRMED' },
      orderBy: { createdAt: 'asc' },
    });

    sendSuccess(res, {
      totalMerchants,
      totalAgents,
      activeAgents,
      todayTransactions,
      pendingTransactions,
      totalVolume: totalVolume._sum.amount || 0,
      totalRevenue: totalRevenue._sum.commissionAmount || 0,
      last7days,
    });
  } catch {
    sendError(res, 'Failed to fetch stats', 500);
  }
}

// ─── Agents ───────────────────────────────────────────────────────────────────

export async function listAgents(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [agents, total] = await Promise.all([
      prisma.agent.findMany({
        skip,
        take: limit,
        include: { user: { select: { email: true, firstName: true, lastName: true, phone: true } }, wallets: { include: { paymentMethod: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.agent.count(),
    ]);

    sendPaginated(res, agents, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch agents', 500);
  }
}

export async function createAgent(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, firstName, lastName, phone, country, commissionRate, minAmount, maxAmount, dailyLimit, notes } = req.body;

    const user = await createUser({ email, password, firstName, lastName, role: UserRole.AGENT, phone });
    const agent = await prisma.agent.create({
      data: {
        userId: user.id,
        name: `${firstName} ${lastName}`,
        country,
        commissionRate: commissionRate || 0.07,
        minAmount: minAmount || 500,
        maxAmount: maxAmount || 500000,
        dailyLimit: dailyLimit || 5000000,
        notes,
      },
    });

    sendSuccess(res, { user, agent }, 'Agent created', 201);
  } catch (err: unknown) {
    sendError(res, err instanceof Error ? err.message : 'Failed to create agent', 400);
  }
}

export async function adjustAgentBalance(req: Request, res: Response): Promise<void> {
  try {
    const { agentId } = req.params;
    const { amount, type, description } = req.body;

    if (!amount || !type || !['DEBIT', 'CREDIT'].includes(type)) {
      sendError(res, 'Invalid amount or type');
      return;
    }

    await updateAgentBalance(agentId, parseFloat(amount), type, 'ADMIN_ADJUSTMENT', description);
    const agent = await prisma.agent.findUnique({ where: { id: agentId } });
    sendSuccess(res, { balance: agent?.balance }, 'Balance adjusted');
  } catch {
    sendError(res, 'Failed to adjust balance', 500);
  }
}

export async function freezeAgent(req: Request, res: Response): Promise<void> {
  try {
    const { agentId } = req.params;
    const agent = await prisma.agent.update({
      where: { id: agentId },
      data: { status: AgentStatus.SUSPENDED },
    });
    sendSuccess(res, agent, 'Agent frozen');
  } catch {
    sendError(res, 'Failed to freeze agent', 500);
  }
}

// ─── Merchants ────────────────────────────────────────────────────────────────

export async function listMerchants(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [merchants, total] = await Promise.all([
      prisma.merchant.findMany({
        skip,
        take: limit,
        include: { user: { select: { email: true, firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.merchant.count(),
    ]);

    sendPaginated(res, merchants, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch merchants', 500);
  }
}

export async function createMerchant(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, firstName, lastName, phone, name, website, webhookUrl, allowedCountries, allowedMethods, commissionRate, minAmount, maxAmount, dailyLimit } = req.body;

    const user = await createUser({ email, password, firstName, lastName, role: UserRole.MERCHANT, phone });
    const apiKey = generateApiKey();
    const apiSecret = generateApiSecret();
    const webhookSecret = generateApiSecret();

    const merchant = await prisma.merchant.create({
      data: {
        userId: user.id,
        name,
        website,
        webhookUrl,
        webhookSecret,
        apiKey,
        apiSecret,
        allowedCountries: allowedCountries || [],
        allowedMethods: allowedMethods || [],
        commissionRate: commissionRate || 0,
        minAmount: minAmount || 0,
        maxAmount: maxAmount || 1000000,
        dailyLimit: dailyLimit || 10000000,
      },
    });

    sendSuccess(res, { user, merchant }, 'Merchant created', 201);
  } catch (err: unknown) {
    sendError(res, err instanceof Error ? err.message : 'Failed to create merchant', 400);
  }
}

export async function updateMerchant(req: Request, res: Response): Promise<void> {
  try {
    const { merchantId } = req.params;
    const updates = req.body;
    delete updates.apiKey;
    delete updates.apiSecret;

    const merchant = await prisma.merchant.update({ where: { id: merchantId }, data: updates });
    sendSuccess(res, merchant, 'Merchant updated');
  } catch {
    sendError(res, 'Failed to update merchant', 500);
  }
}

// ─── Payment Methods ──────────────────────────────────────────────────────────

export async function listPaymentMethods(req: Request, res: Response): Promise<void> {
  try {
    const methods = await prisma.paymentMethod.findMany({
      include: { country: true },
      orderBy: [{ country: { name: 'asc' } }, { sortOrder: 'asc' }],
    });
    sendSuccess(res, methods);
  } catch {
    sendError(res, 'Failed to fetch payment methods', 500);
  }
}

export async function createPaymentMethod(req: Request, res: Response): Promise<void> {
  try {
    const method = await prisma.paymentMethod.create({ data: req.body });
    sendSuccess(res, method, 'Payment method created', 201);
  } catch {
    sendError(res, 'Failed to create payment method', 500);
  }
}

export async function updatePaymentMethod(req: Request, res: Response): Promise<void> {
  try {
    const { methodId } = req.params;
    const method = await prisma.paymentMethod.update({ where: { id: methodId }, data: req.body });
    sendSuccess(res, method, 'Payment method updated');
  } catch {
    sendError(res, 'Failed to update payment method', 500);
  }
}

// ─── Commissions ──────────────────────────────────────────────────────────────

export async function listCommissions(req: Request, res: Response): Promise<void> {
  try {
    const commissions = await prisma.commission.findMany({
      include: { merchant: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, commissions);
  } catch {
    sendError(res, 'Failed to fetch commissions', 500);
  }
}

export async function upsertCommission(req: Request, res: Response): Promise<void> {
  try {
    const { merchantId, country, paymentMethodCode, rate, isGlobal } = req.body;
    const commission = await prisma.commission.create({
      data: { merchantId, country, paymentMethodCode, rate, isGlobal: isGlobal || false },
    });
    sendSuccess(res, commission, 'Commission saved', 201);
  } catch {
    sendError(res, 'Failed to save commission', 500);
  }
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export async function listTransactions(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const { status, merchantId, agentId, country, from, to } = req.query;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (merchantId) where.merchantId = merchantId;
    if (agentId) where.agentId = agentId;
    if (country) where.country = country;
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
        include: {
          merchant: { select: { name: true } },
          agent: { select: { name: true } },
          paymentMethod: { select: { name: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.transaction.count({ where }),
    ]);

    sendPaginated(res, transactions, total, page, limit);
  } catch {
    sendError(res, 'Failed to fetch transactions', 500);
  }
}

// ─── Countries ────────────────────────────────────────────────────────────────

export async function listCountries(req: Request, res: Response): Promise<void> {
  try {
    const countries = await prisma.country.findMany({
      include: { paymentMethods: true },
      orderBy: { sortOrder: 'asc' },
    });
    sendSuccess(res, countries);
  } catch {
    sendError(res, 'Failed to fetch countries', 500);
  }
}

export async function toggleCountry(req: Request, res: Response): Promise<void> {
  try {
    const { countryId } = req.params;
    const country = await prisma.country.findUnique({ where: { id: countryId } });
    if (!country) { sendError(res, 'Country not found', 404); return; }
    const updated = await prisma.country.update({
      where: { id: countryId },
      data: { isEnabled: !country.isEnabled },
    });
    sendSuccess(res, updated, `Country ${updated.isEnabled ? 'enabled' : 'disabled'}`);
  } catch {
    sendError(res, 'Failed to toggle country', 500);
  }
}
