import { Router } from 'express';
import { getAgentDetails, submitPayment, confirmTransaction, rejectTransaction } from '../controllers/paymentController';
import { authenticate, authorize, authenticateMerchant } from '../middleware/auth';
import { apiRateLimit } from '../middleware/rateLimiter';
import { UserRole } from '@prisma/client';

const router = Router();

// Merchant-facing public API
router.get('/get-agent', apiRateLimit, authenticateMerchant, getAgentDetails);
router.post('/submit-payment', apiRateLimit, authenticateMerchant, submitPayment);

// Agent actions (authenticated)
router.post('/transactions/:transactionId/confirm', authenticate, authorize(UserRole.AGENT, UserRole.ADMIN), confirmTransaction);
router.post('/transactions/:transactionId/reject', authenticate, authorize(UserRole.AGENT, UserRole.ADMIN), rejectTransaction);

export default router;
