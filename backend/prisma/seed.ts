import { PrismaClient, UserRole, AgentStatus, MerchantStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Countries
  const countries = await Promise.all([
    prisma.country.upsert({ where: { code: 'DZ' }, update: {}, create: { code: 'DZ', name: 'Algeria', nameAr: 'الجزائر', nameFr: 'Algérie', currency: 'Algerian Dinar', currencyCode: 'DZD', flagEmoji: '🇩🇿', sortOrder: 1 } }),
    prisma.country.upsert({ where: { code: 'MA' }, update: {}, create: { code: 'MA', name: 'Morocco', nameAr: 'المغرب', nameFr: 'Maroc', currency: 'Moroccan Dirham', currencyCode: 'MAD', flagEmoji: '🇲🇦', sortOrder: 2 } }),
    prisma.country.upsert({ where: { code: 'EG' }, update: {}, create: { code: 'EG', name: 'Egypt', nameAr: 'مصر', nameFr: 'Égypte', currency: 'Egyptian Pound', currencyCode: 'EGP', flagEmoji: '🇪🇬', sortOrder: 3 } }),
    prisma.country.upsert({ where: { code: 'LY' }, update: {}, create: { code: 'LY', name: 'Libya', nameAr: 'ليبيا', nameFr: 'Libye', currency: 'Libyan Dinar', currencyCode: 'LYD', flagEmoji: '🇱🇾', sortOrder: 4 } }),
    prisma.country.upsert({ where: { code: 'MR' }, update: {}, create: { code: 'MR', name: 'Mauritania', nameAr: 'موريتانيا', nameFr: 'Mauritanie', currency: 'Mauritanian Ouguiya', currencyCode: 'MRU', flagEmoji: '🇲🇷', sortOrder: 5 } }),
    prisma.country.upsert({ where: { code: 'IQ' }, update: {}, create: { code: 'IQ', name: 'Iraq', nameAr: 'العراق', nameFr: 'Irak', currency: 'Iraqi Dinar', currencyCode: 'IQD', flagEmoji: '🇮🇶', sortOrder: 6 } }),
  ]);

  const [dz, ma, eg, ly, mr, iq] = countries;

  // Payment Methods
  const paymentMethods = [
    // Algeria
    { countryId: dz.id, name: 'BaridiMob', nameAr: 'بريدي موب', nameFr: 'BaridiMob', code: 'DZ_BARIDIMOB', type: 'mobile_wallet', sortOrder: 1 },
    { countryId: dz.id, name: 'CCP Transfer', nameAr: 'تحويل بريدي', nameFr: 'Virement CCP', code: 'DZ_CCP', type: 'postal', sortOrder: 2 },
    // Morocco
    { countryId: ma.id, name: 'CIH Bank', nameAr: 'بنك CIH', nameFr: 'CIH Bank', code: 'MA_CIH', type: 'bank', sortOrder: 1 },
    { countryId: ma.id, name: 'Attijariwafa Bank', nameAr: 'التجاري وفا بنك', nameFr: 'Attijariwafa Bank', code: 'MA_ATTIJARIWAFA', type: 'bank', sortOrder: 2 },
    { countryId: ma.id, name: 'WafaCash', nameAr: 'وفا كاش', nameFr: 'WafaCash', code: 'MA_WAFACASH', type: 'cash', sortOrder: 3 },
    { countryId: ma.id, name: 'CashPlus', nameAr: 'كاش بلاس', nameFr: 'CashPlus', code: 'MA_CASHPLUS', type: 'cash', sortOrder: 4 },
    { countryId: ma.id, name: 'Inwi Money', nameAr: 'إنوي موني', nameFr: 'Inwi Money', code: 'MA_INWI', type: 'mobile_wallet', sortOrder: 5 },
    // Egypt
    { countryId: eg.id, name: 'Vodafone Cash', nameAr: 'فودافون كاش', nameFr: 'Vodafone Cash', code: 'EG_VODAFONE', type: 'mobile_wallet', sortOrder: 1 },
    { countryId: eg.id, name: 'Orange Money', nameAr: 'أورنج موني', nameFr: 'Orange Money', code: 'EG_ORANGE', type: 'mobile_wallet', sortOrder: 2 },
    { countryId: eg.id, name: 'Etisalat Cash', nameAr: 'اتصالات كاش', nameFr: 'Etisalat Cash', code: 'EG_ETISALAT', type: 'mobile_wallet', sortOrder: 3 },
    { countryId: eg.id, name: 'Fawry', nameAr: 'فوري', nameFr: 'Fawry', code: 'EG_FAWRY', type: 'payment_network', sortOrder: 4 },
    { countryId: eg.id, name: 'Bank Transfer', nameAr: 'تحويل بنكي', nameFr: 'Virement bancaire', code: 'EG_BANK', type: 'bank', sortOrder: 5 },
    // Libya
    { countryId: ly.id, name: 'Libyana Mobile Money', nameAr: 'ليبيانا موبايل موني', nameFr: 'Libyana Mobile Money', code: 'LY_LIBYANA', type: 'mobile_wallet', sortOrder: 1 },
    { countryId: ly.id, name: 'Almadar Mobile Money', nameAr: 'المدار موبايل موني', nameFr: 'Almadar Mobile Money', code: 'LY_ALMADAR', type: 'mobile_wallet', sortOrder: 2 },
    { countryId: ly.id, name: 'Bank Transfer', nameAr: 'تحويل بنكي', nameFr: 'Virement bancaire', code: 'LY_BANK', type: 'bank', sortOrder: 3 },
    // Mauritania
    { countryId: mr.id, name: 'Bankily', nameAr: 'بنكيلي', nameFr: 'Bankily', code: 'MR_BANKILY', type: 'mobile_wallet', sortOrder: 1 },
    { countryId: mr.id, name: 'Masrvi', nameAr: 'مصرفي', nameFr: 'Masrvi', code: 'MR_MASRVI', type: 'mobile_wallet', sortOrder: 2 },
    { countryId: mr.id, name: 'Sadad', nameAr: 'سداد', nameFr: 'Sadad', code: 'MR_SADAD', type: 'payment_network', sortOrder: 3 },
    // Iraq
    { countryId: iq.id, name: 'ZainCash', nameAr: 'زين كاش', nameFr: 'ZainCash', code: 'IQ_ZAINCASH', type: 'mobile_wallet', sortOrder: 1 },
    { countryId: iq.id, name: 'AsiaHawala', nameAr: 'آسيا حوالة', nameFr: 'AsiaHawala', code: 'IQ_ASIAHAWALA', type: 'hawala', sortOrder: 2 },
    { countryId: iq.id, name: 'FastPay', nameAr: 'فاست باي', nameFr: 'FastPay', code: 'IQ_FASTPAY', type: 'mobile_wallet', sortOrder: 3 },
    { countryId: iq.id, name: 'NassWallet', nameAr: 'ناس ووليت', nameFr: 'NassWallet', code: 'IQ_NASSWALLET', type: 'mobile_wallet', sortOrder: 4 },
  ];

  for (const pm of paymentMethods) {
    await prisma.paymentMethod.upsert({ where: { code: pm.code }, update: {}, create: pm });
  }

  // Admin user
  const adminPasswordHash = await bcrypt.hash('Admin@123456', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@localpayhub.com' },
    update: {},
    create: {
      email: 'admin@localpayhub.com',
      passwordHash: adminPasswordHash,
      firstName: 'Super',
      lastName: 'Admin',
      role: UserRole.ADMIN,
      isVerified: true,
    },
  });

  // Demo Agent
  const agentPasswordHash = await bcrypt.hash('Agent@123456', 12);
  const agentUser = await prisma.user.upsert({
    where: { email: 'agent1@localpayhub.com' },
    update: {},
    create: {
      email: 'agent1@localpayhub.com',
      passwordHash: agentPasswordHash,
      firstName: 'Ahmed',
      lastName: 'Benali',
      role: UserRole.AGENT,
      phone: '+213555123456',
      isVerified: true,
    },
  });

  const agent = await prisma.agent.upsert({
    where: { userId: agentUser.id },
    update: {},
    create: {
      userId: agentUser.id,
      name: 'Ahmed Benali',
      country: 'DZ',
      balance: 2000000,
      commissionRate: 0.07,
      performanceScore: 95,
      status: AgentStatus.ACTIVE,
    },
  });

  // Demo Merchant
  const merchantPasswordHash = await bcrypt.hash('Merchant@123456', 12);
  const merchantUser = await prisma.user.upsert({
    where: { email: 'merchant1@localpayhub.com' },
    update: {},
    create: {
      email: 'merchant1@localpayhub.com',
      passwordHash: merchantPasswordHash,
      firstName: 'BetZone',
      lastName: 'Platform',
      role: UserRole.MERCHANT,
      isVerified: true,
    },
  });

  await prisma.merchant.upsert({
    where: { userId: merchantUser.id },
    update: {},
    create: {
      userId: merchantUser.id,
      name: 'BetZone Platform',
      website: 'https://betzone.example.com',
      apiKey: 'lph_demo_merchant_key_001',
      apiSecret: 'demo_merchant_secret_001',
      webhookUrl: 'https://betzone.example.com/webhook',
      webhookSecret: 'demo_webhook_secret',
      allowedCountries: ['DZ', 'MA', 'EG'],
      allowedMethods: ['DZ_BARIDIMOB', 'DZ_CCP', 'MA_CIH'],
      commissionRate: 0.02,
      status: MerchantStatus.ACTIVE,
    },
  });

  // Global commission
  await prisma.commission.upsert({
    where: { id: 'global-default' },
    update: {},
    create: {
      id: 'global-default',
      rate: 0.05,
      isGlobal: true,
    },
  }).catch(() => prisma.commission.create({ data: { rate: 0.05, isGlobal: true } }));

  console.log('✅ Seed completed!');
  console.log('Admin: admin@localpayhub.com / Admin@123456');
  console.log('Agent: agent1@localpayhub.com / Agent@123456');
  console.log('Merchant: merchant1@localpayhub.com / Merchant@123456');
}

main().catch(console.error).finally(() => prisma.$disconnect());
