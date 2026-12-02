import { z } from 'zod';

export const TREND_RANGES = ['7d', '30d', '12m'] as const;
export type TrendRange = (typeof TREND_RANGES)[number];

export const TREND_INTERVALS = ['day', 'month'] as const;
export type TrendInterval = (typeof TREND_INTERVALS)[number];

export const patientsPerDoctorQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const trendsQuerySchema = z
  .object({
    range: z.enum(TREND_RANGES).default('30d'),
    interval: z.enum(TREND_INTERVALS).optional(),
  })
  .transform((data) => ({
    range: data.range,
    interval: data.interval ?? (data.range === '12m' ? ('month' as const) : ('day' as const)),
  }));

export type PatientsPerDoctorQuery = z.infer<typeof patientsPerDoctorQuerySchema>;
export type TrendsQuery = z.infer<typeof trendsQuerySchema>;
