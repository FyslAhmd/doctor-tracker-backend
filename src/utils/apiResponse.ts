import type { Response } from 'express';
import type { PaginationMeta } from './pagination';

export interface SuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
  message?: string;
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200, message?: string): void {
  const payload: SuccessResponse<T> = {
    success: true,
    data,
    ...(message ? { message } : {}),
  };
  res.status(statusCode).json(payload);
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  statusCode = 200,
  message?: string
): void {
  const payload: PaginatedResponse<T> = {
    success: true,
    data,
    meta,
    ...(message ? { message } : {}),
  };
  res.status(statusCode).json(payload);
}
