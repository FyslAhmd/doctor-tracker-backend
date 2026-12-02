import type { CookieOptions } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import type { UserRole } from '../modules/auth/user.model';
import { ApiError } from './ApiError';

export const AUTH_COOKIE_NAME = 'dt_token';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
}

const DEFAULT_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 1 day

function parseDurationToMs(duration: string): number {
  const match = /^(\d+)([smhd])$/i.exec(duration.trim());
  if (!match) {
    return DEFAULT_COOKIE_MAX_AGE_MS;
  }

  const value = Number(match[1]);
  const unit = (match[2] ?? 'd').toLowerCase();

  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      return DEFAULT_COOKIE_MAX_AGE_MS;
  }
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof (decoded as { role?: unknown }).role !== 'string'
  ) {
    throw ApiError.unauthorized('Invalid authentication token.');
  }

  return {
    sub: decoded.sub,
    role: (decoded as { role: UserRole }).role,
  };
}

export function getAuthCookieOptions(): CookieOptions {
  const isSecure = env.COOKIE_SECURE || env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getClearCookieOptions(): CookieOptions {
  const isSecure = env.COOKIE_SECURE || env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
  };
}
