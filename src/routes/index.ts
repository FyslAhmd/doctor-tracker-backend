import { Router } from 'express';
import { getDbStatus } from '../config/db';
import { sendSuccess } from '../utils/apiResponse';
import authRoutes from './auth.routes';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, {
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: getDbStatus(),
  });
});

router.use('/auth', authRoutes);

export default router;
