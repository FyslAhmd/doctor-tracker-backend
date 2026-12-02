import { z } from 'zod';
import {
  objectIdSchema,
  optionalDateString,
  optionalTrimmedString,
  paginationQueryFields,
  PHONE_REGEX,
} from '../../utils/common.validator';
import { PATIENT_CONDITIONS, PATIENT_GENDERS } from './patient.model';

const optionalEmailCreate = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val.toLowerCase()))
  .pipe(z.string().email('Please provide a valid email address').optional())
  .optional();

const optionalEmailUpdate = z
  .union([
    z.literal(''),
    z
      .string()
      .trim()
      .email('Please provide a valid email address')
      .transform((val) => val.toLowerCase()),
  ])
  .optional();

const optionalNotesCreate = z
  .string()
  .trim()
  .max(1000, 'Notes must be at most 1000 characters')
  .transform((val) => (val.length === 0 ? undefined : val))
  .optional();

const optionalNotesUpdate = z
  .string()
  .trim()
  .max(1000, 'Notes must be at most 1000 characters')
  .optional();

const optionalConditionQuery = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val))
  .pipe(z.enum(PATIENT_CONDITIONS).optional())
  .optional();

const optionalGenderQuery = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val))
  .pipe(z.enum(PATIENT_GENDERS).optional())
  .optional();

const optionalDoctorIdQuery = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val))
  .pipe(objectIdSchema.optional())
  .optional();

export const createPatientBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  age: z.coerce
    .number()
    .int('Age must be a whole number')
    .min(0, 'Age must be between 0 and 120')
    .max(120, 'Age must be between 0 and 120'),
  gender: z.enum(PATIENT_GENDERS),
  phone: z.string().trim().regex(PHONE_REGEX, 'Please provide a valid phone number'),
  email: optionalEmailCreate,
  condition: z.enum(PATIENT_CONDITIONS),
  notes: optionalNotesCreate,
});

export const updatePatientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters')
      .optional(),
    age: z.coerce
      .number()
      .int('Age must be a whole number')
      .min(0, 'Age must be between 0 and 120')
      .max(120, 'Age must be between 0 and 120')
      .optional(),
    gender: z.enum(PATIENT_GENDERS).optional(),
    phone: z.string().trim().regex(PHONE_REGEX, 'Please provide a valid phone number').optional(),
    email: optionalEmailUpdate,
    condition: z.enum(PATIENT_CONDITIONS).optional(),
    notes: optionalNotesUpdate,
    doctor: objectIdSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const patientIdParamSchema = z.object({
  id: objectIdSchema,
});

export const doctorPatientParamsSchema = z.object({
  id: objectIdSchema,
  patientId: objectIdSchema,
});

const baseListPatientsFields = {
  ...paginationQueryFields,
  search: optionalTrimmedString,
  condition: optionalConditionQuery,
  gender: optionalGenderQuery,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
  sortBy: z.enum(['createdAt', 'name', 'age']).default('createdAt'),
};

export const listPatientsQuerySchema = z
  .object({
    ...baseListPatientsFields,
    doctor: optionalDoctorIdQuery,
  })
  .refine(
    (data) => {
      if (data.dateFrom && data.dateTo) {
        return new Date(data.dateFrom) <= new Date(data.dateTo);
      }
      return true;
    },
    {
      message: 'dateFrom must be before or equal to dateTo',
      path: ['dateFrom'],
    }
  );

export const listDoctorPatientsQuerySchema = z
  .object({
    ...baseListPatientsFields,
  })
  .refine(
    (data) => {
      if (data.dateFrom && data.dateTo) {
        return new Date(data.dateFrom) <= new Date(data.dateTo);
      }
      return true;
    },
    {
      message: 'dateFrom must be before or equal to dateTo',
      path: ['dateFrom'],
    }
  );

export type CreatePatientInput = z.infer<typeof createPatientBodySchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type PatientIdParam = z.infer<typeof patientIdParamSchema>;
export type DoctorPatientParams = z.infer<typeof doctorPatientParamsSchema>;
export type ListPatientsQuery = z.infer<typeof listPatientsQuerySchema>;
export type ListDoctorPatientsQuery = z.infer<typeof listDoctorPatientsQuerySchema>;
