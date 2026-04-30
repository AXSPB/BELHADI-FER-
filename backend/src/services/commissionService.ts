import { prisma } from './prisma';
import { cache } from '../config/redis';

export interface CommissionResult {
  rate: number;
  commissionAmount: number;
  agentEarning: number;
  netAmount: number;
}

export async function calculateCommission(
  amount: number,
  merchantId: string,
  agentId: string,
  country: string,
  paymentMethodCode: string
): Promise<CommissionResult> {
  const cacheKey = `commission:${merchantId}:${country}:${paymentMethodCode}`;
  let rate = await cache.get<number>(cacheKey);

  if (rate === null) {
    // Priority: merchant+country+method > merchant+country > merchant > country > global
    const commissions = await prisma.commission.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    const merchantCountryMethod = commissions.find(
      (c) => c.merchantId === merchantId && c.country === country && c.paymentMethodCode === paymentMethodCode
    );
    const merchantCountry = commissions.find(
      (c) => c.merchantId === merchantId && c.country === country && !c.paymentMethodCode
    );
    const merchantOnly = commissions.find(
      (c) => c.merchantId === merchantId && !c.country && !c.paymentMethodCode
    );
    const countryOnly = commissions.find(
      (c) => !c.merchantId && c.country === country && !c.paymentMethodCode
    );
    const global = commissions.find((c) => c.isGlobal);

    const commission = merchantCountryMethod || merchantCountry || merchantOnly || countryOnly || global;
    rate = commission ? commission.rate.toNumber() : 0.05;

    await cache.set(cacheKey, rate, 300);
  }

  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  const agentCommissionRate = agent?.commissionRate.toNumber() || 0.07;

  const commissionAmount = amount * rate;
  const agentEarning = amount * agentCommissionRate;
  const netAmount = amount - commissionAmount;

  return { rate, commissionAmount, agentEarning, netAmount };
}
