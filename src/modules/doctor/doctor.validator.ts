import { z } from 'zod';
import {
  objectIdSchema,
  optionalDateString,
  optionalTrimmedString,
  paginationQueryFields,
  PHONE_REGEX,
} from '../../utils/common.validator';

export const createDoctorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  specialization: z
    .string()
    .trim()
    .min(2, 'Specialization must be at least 2 characters')
    .max(100, 'Specialization must be at most 100 characters'),
  hospital: z
    .string()
    .trim()
    .min(2, 'Hospital must be at least 2 characters')
    .max(150, 'Hospital must be at most 150 characters'),
  phone: z.string().trim().regex(PHONE_REGEX, 'Please provide a valid phone number'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
});

export const updateDoctorSchema = createDoctorSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const doctorIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listDoctorsQuerySchema = z
  .object({
    ...paginationQueryFields,
    search: optionalTrimmedString,
    specialization: optionalTrimmedString,
    hospital: optionalTrimmedString,
    dateFrom: optionalDateString,
    dateTo: optionalDateString,
    sortBy: z.enum(['createdAt', 'name', 'patientCount']).default('createdAt'),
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

export type CreateDoctorInput = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
export type DoctorIdParam = z.infer<typeof doctorIdParamSchema>;
export type ListDoctorsQuery = z.infer<typeof listDoctorsQuerySchema>;
