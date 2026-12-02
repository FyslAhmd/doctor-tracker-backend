import { User, type UserRole } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { signAuthToken } from '../utils/jwt';
import type { LoginInput } from '../validators/auth.validator';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await User.findOne({ email: input.email }).select('+password');

  if (!user) {
    throw ApiError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
  }

  const token = signAuthToken({
    sub: user._id.toString(),
    role: user.role,
  });

  return {
    token,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId).select('_id name email role createdAt updatedAt').lean();

  if (!user) {
    throw ApiError.unauthorized('User account no longer exists');
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
