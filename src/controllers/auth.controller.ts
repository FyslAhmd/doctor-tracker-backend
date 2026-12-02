import type { RequestHandler } from 'express';
import * as authService from '../services/auth.service';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { AUTH_COOKIE_NAME, getAuthCookieOptions, getClearCookieOptions } from '../utils/jwt';
import type { LoginInput } from '../validators/auth.validator';

export const login = asyncHandler(async (req, res) => {
  const input = req.body as LoginInput;
  const { token, user } = await authService.login(input);

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  sendSuccess(res, { user }, 200, 'Logged in successfully');
});

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());
  sendSuccess(res, null, 200, 'Logged out successfully');
};

export const me = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }

  const user = await authService.getCurrentUser(req.user.id);
  sendSuccess(res, { user });
});
