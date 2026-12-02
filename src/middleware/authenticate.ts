import type { Request } from 'express';
import { User } from '../modules/auth/user.model';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt';

function extractAuthCookie(req: Request): string | undefined {
  const cookies: unknown = req.cookies;
  if (typeof cookies !== 'object' || cookies === null) {
    return undefined;
  }

  const rawToken = (cookies as Record<string, unknown>)[AUTH_COOKIE_NAME];
  return typeof rawToken === 'string' && rawToken.length > 0 ? rawToken : undefined;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAuthCookie(req);

  if (!token) {
    throw ApiError.unauthorized('Authentication required');
  }

  const payload = verifyAuthToken(token);

  const user = await User.findById(payload.sub).select('_id name email role').lean();

  if (!user) {
    throw ApiError.unauthorized('User account no longer exists');
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };

  next();
});
