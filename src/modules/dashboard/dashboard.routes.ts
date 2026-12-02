import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import * as dashboardController from './dashboard.controller';
import { patientsPerDoctorQuerySchema, trendsQuerySchema } from './dashboard.validator';

const router = Router();

// All dashboard endpoints require authenticated admin
router.use(authenticate, authorize('admin'));

router.get('/summary', dashboardController.getSummary);
router.get(
  '/patients-per-doctor',
  validate({ query: patientsPerDoctorQuerySchema }),
  dashboardController.getPatientsPerDoctor
);
router.get('/trends', validate({ query: trendsQuerySchema }), dashboardController.getTrends);
router.get('/conditions', dashboardController.getConditions);
router.get('/specializations', dashboardController.getSpecializations);

export default router;
