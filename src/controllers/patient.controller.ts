import * as patientService from '../services/patient.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import type { DoctorIdParam } from '../validators/doctor.validator';
import type {
  CreatePatientInput,
  DoctorPatientParams,
  ListDoctorPatientsQuery,
  ListPatientsQuery,
  PatientIdParam,
  UpdatePatientInput,
} from '../validators/patient.validator';

export const listPatients = asyncHandler(async (req, res) => {
  const query = req.query as unknown as ListPatientsQuery;
  const { patients, meta } = await patientService.listPatients(query);
  sendPaginated(res, patients, meta);
});

export const getPatientById = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as PatientIdParam;
  const patient = await patientService.getPatientById(id);
  sendSuccess(res, patient);
});

export const updatePatient = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as PatientIdParam;
  const input = req.body as UpdatePatientInput;
  const patient = await patientService.updatePatient(id, input);
  sendSuccess(res, patient, 200, 'Patient updated successfully');
});

export const deletePatient = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as PatientIdParam;
  const result = await patientService.deletePatient(id);
  sendSuccess(res, result, 200, 'Patient deleted successfully');
});

export const listDoctorPatients = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as DoctorIdParam;
  const query = req.query as unknown as ListDoctorPatientsQuery;
  const { patients, meta } = await patientService.listDoctorPatients(id, query);
  sendPaginated(res, patients, meta);
});

export const createDoctorPatient = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as DoctorIdParam;
  const input = req.body as CreatePatientInput;
  const patient = await patientService.createPatientForDoctor(id, input);
  sendSuccess(res, patient, 201, 'Patient added successfully');
});

export const deleteDoctorPatient = asyncHandler(async (req, res) => {
  const { id, patientId } = req.params as unknown as DoctorPatientParams;
  const result = await patientService.deleteDoctorPatient(id, patientId);
  sendSuccess(res, result, 200, 'Patient removed from doctor successfully');
});
