import { prisma } from './prisma';
import { cache } from '../config/redis';
import { logger } from '../utils/logger';
import { AgentStatus } from '@prisma/client';

interface RouteRequest {
  country: string;
  paymentMethodCode: string;
  amount: number;
  merchantId: string;
}

interface RouteResult {
  agentId: string;
  agentName: string;
  walletId: string;
  accountNumber: string;
  accountName: string;
  instructions: string | null;
  paymentMethodName: string;
  paymentMethodCode: string;
  country: string;
}

export async function routeToAgent(req: RouteRequest): Promise<RouteResult | null> {
  const cacheKey = `route:${req.country}:${req.paymentMethodCode}:${req.merchantId}`;

  const paymentMethod = await prisma.paymentMethod.findFirst({
    where: { code: req.paymentMethodCode, isEnabled: true },
    include: { country: true },
  });

  if (!paymentMethod) {
    logger.warn(`Payment method not found: ${req.paymentMethodCode}`);
    return null;
  }

  const agents = await prisma.agent.findMany({
    where: {
      country: req.country,
      status: AgentStatus.ACTIVE,
      isAvailable: true,
      balance: { gt: 0 },
      minAmount: { lte: req.amount },
      maxAmount: { gte: req.amount },
    },
    include: {
      wallets: {
        where: { paymentMethodId: paymentMethod.id, isActive: true },
        include: { paymentMethod: true },
      },
    },
    orderBy: [
      { performanceScore: 'desc' },
      { balance: 'desc' },
    ],
  });

  const eligibleAgents = agents.filter(
    (a) =>
      a.wallets.length > 0 &&
      a.balance.toNumber() >= req.amount &&
      (a.dailyLimit.toNumber() - a.dailyProcessed.toNumber()) >= req.amount
  );

  if (eligibleAgents.length === 0) {
    logger.warn(`No eligible agents for ${req.country}/${req.paymentMethodCode}`);
    return null;
  }

  // Weighted round-robin based on performance score
  const selected = selectWeightedAgent(eligibleAgents);
  const wallet = selected.wallets[0];

  await cache.del(cacheKey);

  return {
    agentId: selected.id,
    agentName: selected.name,
    walletId: wallet.id,
    accountNumber: wallet.accountNumber,
    accountName: wallet.accountName,
    instructions: wallet.instructions,
    paymentMethodName: wallet.paymentMethod.name,
    paymentMethodCode: wallet.paymentMethod.code,
    country: selected.country,
  };
}

function selectWeightedAgent(agents: Array<{ performanceScore: { toNumber(): number }; dailyProcessed: { toNumber(): number }; balance: { toNumber(): number } }>) {
  const totalScore = agents.reduce((sum, a) => sum + a.performanceScore.toNumber(), 0);
  let random = Math.random() * totalScore;
  for (const agent of agents) {
    random -= agent.performanceScore.toNumber();
    if (random <= 0) return agent;
  }
  return agents[0];
}

export async function updateAgentBalance(
  agentId: string,
  amount: number,
  type: 'DEBIT' | 'CREDIT',
  reference?: string,
  description?: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const agent = await tx.agent.findUniqueOrThrow({ where: { id: agentId } });
    const currentBalance = agent.balance.toNumber();
    const newBalance = type === 'DEBIT' ? currentBalance - amount : currentBalance + amount;

    await tx.agent.update({
      where: { id: agentId },
      data: {
        balance: newBalance,
        dailyProcessed: type === 'DEBIT'
          ? { increment: amount }
          : agent.dailyProcessed,
        totalProcessed: type === 'DEBIT'
          ? { increment: amount }
          : agent.totalProcessed,
        status: newBalance <= 0 ? AgentStatus.DEPLETED : AgentStatus.ACTIVE,
      },
    });

    await tx.agentBalanceLog.create({
      data: {
        agentId,
        type,
        amount,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        reference,
        description,
      },
    });
  });
}

export async function resetDailyLimits(): Promise<void> {
  const now = new Date();
  await prisma.agent.updateMany({
    where: {
      lastResetAt: { lt: new Date(now.setHours(0, 0, 0, 0)) },
    },
    data: {
      dailyProcessed: 0,
      lastResetAt: new Date(),
    },
  });
  logger.info('Daily limits reset for all agents');
}
