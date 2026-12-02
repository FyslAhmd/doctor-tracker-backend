import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError, type FieldError } from '../utils/ApiError';

interface MongoDuplicateKeyError extends Error {
  code: number;
  keyValue?: Record<string, unknown>;
}

function isDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;
}

interface ErrorResponseBody {
  success: false;
  message: string;
  errors?: FieldError[];
  stack?: string;
}

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: FieldError[] | undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${String(err.value)}`;
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue) : [];
    const field = duplicateFields[0] ?? 'field';
    message = `A record with this ${field} already exists`;
    errors = duplicateFields.map((f) => ({
      field: f,
      message: `${f} must be unique`,
    }));
  } else if (
    err instanceof Error &&
    (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
  ) {
    statusCode = 401;
    message =
      err.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Invalid authentication token.';
  } else if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  if (statusCode >= 500) {
    console.error('[error] Unhandled server error:', err);
  }

  const body: ErrorResponseBody = {
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
    ...(env.NODE_ENV === 'development' && err instanceof Error && err.stack
      ? { stack: err.stack }
      : {}),
  };

  res.status(statusCode).json(body);
};
