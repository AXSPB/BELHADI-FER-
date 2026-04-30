import { Router } from 'express';
import { login, getProfile, updateProfile } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { authRateLimit } from '../middleware/rateLimiter';

const router = Router();

router.post('/login', authRateLimit, login);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);

export default router;
