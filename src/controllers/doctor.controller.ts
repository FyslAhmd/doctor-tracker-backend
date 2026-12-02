import * as doctorService from '../services/doctor.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import type {
  CreateDoctorInput,
  DoctorIdParam,
  ListDoctorsQuery,
  UpdateDoctorInput,
} from '../validators/doctor.validator';

export const createDoctor = asyncHandler(async (req, res) => {
  const input = req.body as CreateDoctorInput;
  const doctor = await doctorService.createDoctor(input);
  sendSuccess(res, doctor, 201, 'Doctor created successfully');
});

export const listDoctors = asyncHandler(async (req, res) => {
  const query = req.query as unknown as ListDoctorsQuery;
  const { doctors, meta } = await doctorService.listDoctors(query);
  sendPaginated(res, doctors, meta);
});

export const getDoctorById = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as DoctorIdParam;
  const doctor = await doctorService.getDoctorById(id);
  sendSuccess(res, doctor);
});

export const getDoctorFilterOptions = asyncHandler(async (_req, res) => {
  const options = await doctorService.getDoctorFilterOptions();
  sendSuccess(res, options);
});

export const updateDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as DoctorIdParam;
  const input = req.body as UpdateDoctorInput;
  const doctor = await doctorService.updateDoctor(id, input);
  sendSuccess(res, doctor, 200, 'Doctor updated successfully');
});

export const deleteDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as DoctorIdParam;
  const result = await doctorService.deleteDoctor(id);
  sendSuccess(res, result, 200, 'Doctor deleted successfully');
});
