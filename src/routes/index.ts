import { Router } from 'express';
import { getDbStatus } from '../config/db';
import { sendSuccess } from '../utils/apiResponse';
import authRoutes from '../modules/auth/auth.routes';
import dashboardRoutes from '../modules/dashboard/dashboard.routes';
import doctorRoutes from '../modules/doctor/doctor.routes';
import patientRoutes from '../modules/patient/patient.routes';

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
router.use('/doctors', doctorRoutes);
router.use('/patients', patientRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
