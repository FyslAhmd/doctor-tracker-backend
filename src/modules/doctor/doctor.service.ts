import type { QueryFilter, SortOrder } from 'mongoose';
import { ApiError } from '../../utils/ApiError';
import { DASHBOARD_CACHE_PREFIX, dashboardCache } from '../../utils/cache';
import { buildDateRangeFilter } from '../../utils/common.validator';
import { escapeRegex } from '../../utils/escapeRegex';
import { buildPaginationMeta, type PaginationMeta } from '../../utils/pagination';
import { Patient } from '../patient/patient.model';
import { Doctor, type IDoctor } from './doctor.model';
import type { CreateDoctorInput, ListDoctorsQuery, UpdateDoctorInput } from './doctor.validator';

const DOCTOR_PROJECTION =
  '_id name specialization hospital phone email patientCount createdAt updatedAt';

export interface DoctorDTO {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  patientCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedDoctorsResult {
  doctors: DoctorDTO[];
  meta: PaginationMeta;
}

export interface DoctorFilterOptions {
  specializations: string[];
  hospitals: string[];
}

function toDoctorDTO(doc: {
  _id: { toString(): string };
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  patientCount: number;
  createdAt: Date;
  updatedAt: Date;
}): DoctorDTO {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    specialization: doc.specialization,
    hospital: doc.hospital,
    phone: doc.phone,
    email: doc.email,
    patientCount: doc.patientCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function createDoctor(input: CreateDoctorInput): Promise<DoctorDTO> {
  const doctor = await Doctor.create(input);
  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);
  return toDoctorDTO(doctor);
}

export async function listDoctors(query: ListDoctorsQuery): Promise<PaginatedDoctorsResult> {
  const { page, limit, search, specialization, hospital, dateFrom, dateTo, sortBy, order } = query;
  const skip = (page - 1) * limit;

  const filter: QueryFilter<IDoctor> = {};

  if (specialization) {
    filter.specialization = specialization;
  }

  if (hospital) {
    filter.hospital = hospital;
  }

  const createdAtRange = buildDateRangeFilter(dateFrom, dateTo);
  if (createdAtRange) {
    filter.createdAt = createdAtRange;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { specialization: safeRegex }, { hospital: safeRegex }];
  }

  const sortDirection: SortOrder = order === 'asc' ? 1 : -1;
  const sort: Record<string, SortOrder> =
    sortBy === 'createdAt'
      ? { createdAt: sortDirection }
      : { [sortBy]: sortDirection, createdAt: -1 };

  const [docs, total] = await Promise.all([
    Doctor.find(filter).select(DOCTOR_PROJECTION).sort(sort).skip(skip).limit(limit).lean(),
    Doctor.countDocuments(filter),
  ]);

  return {
    doctors: docs.map(toDoctorDTO),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getDoctorById(id: string): Promise<DoctorDTO> {
  const doctor = await Doctor.findById(id).select(DOCTOR_PROJECTION).lean();

  if (!doctor) {
    throw ApiError.notFound('Doctor not found');
  }

  return toDoctorDTO(doctor);
}

export async function getDoctorFilterOptions(): Promise<DoctorFilterOptions> {
  const [rawSpecializations, rawHospitals] = await Promise.all([
    Doctor.distinct('specialization'),
    Doctor.distinct('hospital'),
  ]);

  const specializations = rawSpecializations
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));

  const hospitals = rawHospitals
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));

  return { specializations, hospitals };
}

export async function updateDoctor(id: string, input: UpdateDoctorInput): Promise<DoctorDTO> {
  const doctor = await Doctor.findByIdAndUpdate(id, input, {
    returnDocument: 'after',
    runValidators: true,
  })
    .select(DOCTOR_PROJECTION)
    .lean();

  if (!doctor) {
    throw ApiError.notFound('Doctor not found');
  }

  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);
  return toDoctorDTO(doctor);
}

export async function deleteDoctor(id: string): Promise<{ id: string; deletedPatients: number }> {
  const deleted = await Doctor.findByIdAndDelete(id).select('_id').lean();

  if (!deleted) {
    throw ApiError.notFound('Doctor not found');
  }

  const cascadeResult = await Patient.deleteMany({ doctor: deleted._id });
  dashboardCache.invalidatePrefix(DASHBOARD_CACHE_PREFIX);

  return {
    id: deleted._id.toString(),
    deletedPatients: cascadeResult.deletedCount,
  };
}
