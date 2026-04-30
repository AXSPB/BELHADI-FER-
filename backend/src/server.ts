import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cron from 'node-cron';

import { config } from './config';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase } from './services/prisma';
import { getRedisClient } from './config/redis';
import { globalRateLimit } from './middleware/rateLimiter';
import { errorHandler, notFound } from './middleware/errorHandler';
import { resetDailyLimits } from './services/agentRouter';

import authRoutes from './routes/auth';
import paymentRoutes from './routes/payment';
import adminRoutes from './routes/admin';
import agentRoutes from './routes/agent';
import merchantRoutes from './routes/merchant';

const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: config.frontendUrl, credentials: true },
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
app.use(globalRateLimit);

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/merchant', merchantRoutes);

// ─── WebSocket ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  logger.debug(`Socket connected: ${socket.id}`);

  socket.on('join-room', (roomId: string) => {
    socket.join(roomId);
  });

  socket.on('send-message', async (data: { roomId: string; message: string; userId: string }) => {
    io.to(data.roomId).emit('new-message', {
      ...data,
      timestamp: new Date().toISOString(),
      id: `${Date.now()}-${Math.random()}`,
    });
  });

  socket.on('disconnect', () => {
    logger.debug(`Socket disconnected: ${socket.id}`);
  });
});

// Export io for use in services
export { io };

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
cron.schedule('0 0 * * *', resetDailyLimits);

// ─── Boot ─────────────────────────────────────────────────────────────────────
async function start() {
  await connectDatabase();
  getRedisClient();
  httpServer.listen(config.port, () => {
    logger.info(`LocalPay Hub backend running on port ${config.port}`);
  });
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  await disconnectDatabase();
  process.exit(0);
});

start().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
