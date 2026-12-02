import { Router } from 'express';
import * as doctorController from '../controllers/doctor.controller';
import * as patientController from '../controllers/patient.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import {
  createDoctorSchema,
  doctorIdParamSchema,
  listDoctorsQuerySchema,
  updateDoctorSchema,
} from '../validators/doctor.validator';
import {
  createPatientBodySchema,
  doctorPatientParamsSchema,
  listDoctorPatientsQuerySchema,
} from '../validators/patient.validator';

const router = Router();

// All doctor endpoints require authenticated admin
router.use(authenticate, authorize('admin'));

// Must be declared before /:id so "filters" is not matched as an ObjectId
router.get('/filters/options', doctorController.getDoctorFilterOptions);

router.post('/', validate({ body: createDoctorSchema }), doctorController.createDoctor);
router.get('/', validate({ query: listDoctorsQuerySchema }), doctorController.listDoctors);
router.get('/:id', validate({ params: doctorIdParamSchema }), doctorController.getDoctorById);
router.patch(
  '/:id',
  validate({ params: doctorIdParamSchema, body: updateDoctorSchema }),
  doctorController.updateDoctor
);
router.delete('/:id', validate({ params: doctorIdParamSchema }), doctorController.deleteDoctor);

// Nested doctor-patient endpoints (§8.2)
router.get(
  '/:id/patients',
  validate({ params: doctorIdParamSchema, query: listDoctorPatientsQuerySchema }),
  patientController.listDoctorPatients
);
router.post(
  '/:id/patients',
  validate({ params: doctorIdParamSchema, body: createPatientBodySchema }),
  patientController.createDoctorPatient
);
router.delete(
  '/:id/patients/:patientId',
  validate({ params: doctorPatientParamsSchema }),
  patientController.deleteDoctorPatient
);

export default router;
