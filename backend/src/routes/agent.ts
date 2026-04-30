import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import {
  getAgentDashboard, getPendingTransactions, getTransactionHistory,
  addWallet, updateWallet, setAvailability,
} from '../controllers/agentController';

const router = Router();
router.use(authenticate, authorize(UserRole.AGENT, UserRole.ADMIN));

router.get('/dashboard', getAgentDashboard);
router.get('/transactions/pending', getPendingTransactions);
router.get('/transactions', getTransactionHistory);
router.post('/wallets', addWallet);
router.put('/wallets/:walletId', updateWallet);
router.post('/availability', setAvailability);

export default router;
