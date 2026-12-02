import { Router } from 'express';
import * as patientController from '../controllers/patient.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import {
  listPatientsQuerySchema,
  patientIdParamSchema,
  updatePatientSchema,
} from '../validators/patient.validator';

const router = Router();

// All patient endpoints require authenticated admin
router.use(authenticate, authorize('admin'));

router.get('/', validate({ query: listPatientsQuerySchema }), patientController.listPatients);
router.get('/:id', validate({ params: patientIdParamSchema }), patientController.getPatientById);
router.patch(
  '/:id',
  validate({ params: patientIdParamSchema, body: updatePatientSchema }),
  patientController.updatePatient
);
router.delete('/:id', validate({ params: patientIdParamSchema }), patientController.deletePatient);

export default router;
