import { Router } from 'express';
import { getDbStatus } from '../config/db';
import { sendSuccess } from '../utils/apiResponse';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(res, {
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: getDbStatus(),
  });
});

export default router;
