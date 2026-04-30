import { Request, Response } from 'express';
import { loginUser } from '../services/authService';
import { prisma } from '../services/prisma';
import { sendSuccess, sendError } from '../utils/response';

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      sendError(res, 'Email and password required');
      return;
    }
    const result = await loginUser(email, password);
    sendSuccess(res, result, 'Login successful');
  } catch (err: unknown) {
    sendError(res, err instanceof Error ? err.message : 'Login failed', 401);
  }
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { merchant: true, agent: true },
      omit: { passwordHash: true },
    });
    if (!user) { sendError(res, 'User not found', 404); return; }
    sendSuccess(res, user);
  } catch {
    sendError(res, 'Failed to fetch profile', 500);
  }
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    const { firstName, lastName, phone, language } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { firstName, lastName, phone, language },
      omit: { passwordHash: true },
    });
    sendSuccess(res, user, 'Profile updated');
  } catch {
    sendError(res, 'Failed to update profile', 500);
  }
}
