import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getDashboardStats, listAgents, createAgent, adjustAgentBalance, freezeAgent,
  listMerchants, createMerchant, updateMerchant,
  listPaymentMethods, createPaymentMethod, updatePaymentMethod,
  listCommissions, upsertCommission,
  listTransactions,
  listCountries, toggleCountry,
} from '../controllers/adminController';

const router = Router();
router.use(authenticate, authorize(UserRole.ADMIN));

router.get('/stats', getDashboardStats);

router.get('/agents', listAgents);
router.post('/agents', createAgent);
router.post('/agents/:agentId/balance', adjustAgentBalance);
router.post('/agents/:agentId/freeze', freezeAgent);

router.get('/merchants', listMerchants);
router.post('/merchants', createMerchant);
router.put('/merchants/:merchantId', updateMerchant);

router.get('/payment-methods', listPaymentMethods);
router.post('/payment-methods', createPaymentMethod);
router.put('/payment-methods/:methodId', updatePaymentMethod);

router.get('/commissions', listCommissions);
router.post('/commissions', upsertCommission);

router.get('/transactions', listTransactions);

router.get('/countries', listCountries);
router.post('/countries/:countryId/toggle', toggleCountry);

export default router;
