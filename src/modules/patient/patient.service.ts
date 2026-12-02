import type { QueryFilter, SortOrder, Types } from 'mongoose';
import { ApiError } from '../../utils/ApiError';
import { DASHBOARD_CACHE_PREFIX, dashboardCache } from '../../utils/cache';
import { buildDateRangeFilter } from '../../utils/common.validator';
import { escapeRegex } from '../../utils/escapeRegex';
import { buildPaginationMeta, type PaginationMeta } from '../../utils/pagination';
import { Doctor } from '../doctor/doctor.model';
import { Patient, type IPatient, type PatientCondition, type PatientGender } from './patient.model';
import type {
  CreatePatientInput,
  ListDoctorPatientsQuery,
  ListPatientsQuery,
  UpdatePatientInput,
} from './patient.validator';

const PATIENT_PROJECTION =
  '_id name age gender phone email condition notes doctor createdAt updatedAt';
const DOCTOR_POPULATE_SELECT = '_id name specialization';

export interface PopulatedDoctorSummary {
  _id: string;
  name: string;
  specialization: string;
}

export interface PatientDTO {
  _id: string;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: PatientCondition;
  notes?: string;
  doctor: PopulatedDoctorSummary | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedPatientsResult {
  patients: PatientDTO[];
  meta: PaginationMeta;
}

interface RawPopulatedDoctor {
  _id: Types.ObjectId;
  name: string;
  specialization: string;
}

interface RawPopulatedPatient {
  _id: Types.ObjectId;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: PatientCondition;
  notes?: string;
  doctor: RawPopulatedDoctor | null;
  createdAt: Date;
  updatedAt: Date;
}

function toPatientDTO(doc: RawPopulatedPatient): PatientDTO {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    age: doc.age,
    gender: doc.gender,
    phone: doc.phone,
    ...(doc.email !== undefined ? { email: doc.email } : {}),
    condition: doc.condition,
    ...(doc.notes !== undefined ? { notes: doc.notes } : {}),
    doctor: doc.doctor
      ? {
          _id: doc.doctor._id.toString(),
          name: doc.doctor.name,
          specialization: doc.doctor.specialization,
        }
      : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function incrementDoctorPatientCount(doctorId: string | Types.ObjectId): Promise<void> {
  await Doctor.updateOne({ _id: doctorId }, { $inc: { patientCount: 1 } });
}

async function decrementDoctorPatientCount(doctorId: string | Types.ObjectId): Promise<void> {
  await Doctor.updateOne(
    { _id: doctorId, patientCount: { $gt: 0 } },
    { $inc: { patientCount: -1 } }
  );
}

export async function listPatients(query: ListPatientsQuery): Promise<PaginatedPatientsResult> {
  const { page, limit, search, condition, gender, doctor, dateFrom, dateTo, sortBy, order } = query;
  const skip = (page - 1) * limit;

  const filter: QueryFilter<IPatient> = {};

  if (condition) {
    filter.condition = condition;
  }

  if (gender) {
    filter.gender = gender;
  }

  if (doctor) {
    filter.doctor = doctor;
  }

  const createdAtRange = buildDateRangeFilter(dateFrom, dateTo);
  if (createdAtRange) {
    filter.createdAt = createdAtRange;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { phone: safeRegex }];
  }

  const sortDirection: SortOrder = order === 'asc' ? 1 : -1;
  const sort: Record<string, SortOrder> =
    sortBy === 'createdAt'
      ? { createdAt: sortDirection }
      : { [sortBy]: sortDirection, createdAt: -1 };

  const [docs, total] = await Promise.all([
    Patient.find(filter)
      .select(PATIENT_PROJECTION)
      .populate<{ doctor: RawPopulatedDoctor | null }>('doctor', DOCTOR_POPULATE_SELECT)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Patient.countDocuments(filter),
  ]);

  return {
    patients: docs.map(toPatientDTO),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function listDoctorPatients(
  doctorId: string,
  query: ListDoctorPatientsQuery
): Promise<PaginatedPatientsResult> {
  const doctorExists = await Doctor.exists({ _id: doctorId });
  if (!doctorExists) {
    throw ApiError.notFound('Doctor not found');
  }

  return listPatients({
    ...query,
    doctor: doctorId,
  });
}

export async function getPatientById(id: string): Promise<PatientDTO> {
  const patient = await Patient.findById(id)
    .select(PATIENT_PROJECTION)
    .populate<{ doctor: RawPopulatedDoctor | null }>('doctor', DOCTOR_POPULATE_SELECT)
    .lean();

  if (!patient) {
    throw ApiError.notFound('Patient not found');
  }

  return toPatientDTO(patient);
}

export async function createPatientForDoctor(
  doctorId: string,
  input: CreatePatientInput
): Promise<PatientDTO> {
  const doctorExists = await Doctor.exists({ _id: doctorId });
  if (!doctorExists) {
    throw ApiError.notFound('Doctor not found');
  }

  const created = await Patient.create({
    ...input,
    doctor: doctorId,
  });

  await incrementDoctorPatientCount(doctorId);
  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);

  const populated = await Patient.findById(created._id)
    .select(PATIENT_PROJECTION)
    .populate<{ doctor: RawPopulatedDoctor | null }>('doctor', DOCTOR_POPULATE_SELECT)
    .lean();

  if (!populated) {
    throw ApiError.internal('Failed to load created patient');
  }

  return toPatientDTO(populated);
}

export async function updatePatient(id: string, input: UpdatePatientInput): Promise<PatientDTO> {
  const existing = await Patient.findById(id).select('_id doctor').lean();
  if (!existing) {
    throw ApiError.notFound('Patient not found');
  }

  const previousDoctorId = existing.doctor.toString();
  const isReassigningDoctor = Boolean(input.doctor && input.doctor !== previousDoctorId);

  if (isReassigningDoctor && input.doctor) {
    const targetDoctorExists = await Doctor.exists({ _id: input.doctor });
    if (!targetDoctorExists) {
      throw ApiError.notFound('Target doctor not found');
    }
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (input.name !== undefined) setFields.name = input.name;
  if (input.age !== undefined) setFields.age = input.age;
  if (input.gender !== undefined) setFields.gender = input.gender;
  if (input.phone !== undefined) setFields.phone = input.phone;
  if (input.condition !== undefined) setFields.condition = input.condition;
  if (input.doctor !== undefined) setFields.doctor = input.doctor;

  if (input.email === '') {
    unsetFields.email = 1;
  } else if (input.email !== undefined) {
    setFields.email = input.email;
  }

  if (input.notes === '') {
    unsetFields.notes = 1;
  } else if (input.notes !== undefined) {
    setFields.notes = input.notes;
  }

  const updateOp: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateOp.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateOp.$unset = unsetFields;

  const updated = await Patient.findByIdAndUpdate(id, updateOp, {
    returnDocument: 'after',
    runValidators: true,
  })
    .select(PATIENT_PROJECTION)
    .populate<{ doctor: RawPopulatedDoctor | null }>('doctor', DOCTOR_POPULATE_SELECT)
    .lean();

  if (!updated) {
    throw ApiError.notFound('Patient not found');
  }

  if (isReassigningDoctor && input.doctor) {
    await Promise.all([
      decrementDoctorPatientCount(previousDoctorId),
      incrementDoctorPatientCount(input.doctor),
    ]);
  }

  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);
  return toPatientDTO(updated);
}

export async function deletePatient(id: string): Promise<{ id: string }> {
  const deleted = await Patient.findByIdAndDelete(id).select('_id doctor').lean();

  if (!deleted) {
    throw ApiError.notFound('Patient not found');
  }

  await decrementDoctorPatientCount(deleted.doctor);
  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);

  return { id: deleted._id.toString() };
}

export async function deleteDoctorPatient(
  doctorId: string,
  patientId: string
): Promise<{ id: string }> {
  const doctorExists = await Doctor.exists({ _id: doctorId });
  if (!doctorExists) {
    throw ApiError.notFound('Doctor not found');
  }

  const deleted = await Patient.findOneAndDelete({
    _id: patientId,
    doctor: doctorId,
  })
    .select('_id doctor')
    .lean();

  if (!deleted) {
    throw ApiError.notFound('Patient not found under this doctor');
  }

  await decrementDoctorPatientCount(doctorId);
  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);

  return { id: deleted._id.toString() };
}
