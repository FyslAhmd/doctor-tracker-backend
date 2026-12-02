import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../utils/pagination';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const objectIdSchema = z.string().trim().regex(OBJECT_ID_REGEX, 'Invalid ID format');

export const optionalTrimmedString = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val))
  .optional();

export const optionalDateString = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? undefined : val))
  .refine(
    (val) => {
      if (val === undefined) return true;
      return !Number.isNaN(Date.parse(val));
    },
    { message: 'Invalid ISO date format' }
  )
  .optional();

export const paginationQueryFields = {
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  order: z.enum(['asc', 'desc']).default('desc'),
};

export const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;
export const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function buildDateRangeFilter(
  dateFrom?: string,
  dateTo?: string
): { $gte?: Date; $lte?: Date } | undefined {
  if (!dateFrom && !dateTo) {
    return undefined;
  }

  const range: { $gte?: Date; $lte?: Date } = {};

  if (dateFrom) {
    range.$gte = new Date(dateFrom);
  }

  if (dateTo) {
    const end = new Date(dateTo);
    if (DATE_ONLY_REGEX.test(dateTo)) {
      end.setUTCHours(23, 59, 59, 999);
    }
    range.$lte = end;
  }

  return range;
}
