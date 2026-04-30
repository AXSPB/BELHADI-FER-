import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getMerchantDashboard, getMerchantTransactions, regenerateApiKey, updateWebhook, getWebhookLogs,
} from '../controllers/merchantController';

const router = Router();
router.use(authenticate, authorize(UserRole.MERCHANT, UserRole.ADMIN));

router.get('/dashboard', getMerchantDashboard);
router.get('/transactions', getMerchantTransactions);
router.post('/regenerate-key', regenerateApiKey);
router.put('/webhook', updateWebhook);
router.get('/webhook-logs', getWebhookLogs);

export default router;
