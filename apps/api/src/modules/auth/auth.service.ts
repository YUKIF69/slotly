import argon2 from 'argon2';
import { prisma } from '../../lib/prisma.js';
import { Prisma, type Role, type User } from '../../generated/prisma/client.js';
import { HttpError } from '../../middleware/error-handler.js';
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiresAt,
} from './tokens.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

export type RequestMeta = { userAgent?: string | undefined };

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  timezone: string;
  createdAt: Date;
};

export type AuthResult = {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    timezone: user.timezone,
    createdAt: user.createdAt,
  };
}

const dummyHash = argon2.hash('dummy-password-for-timing', { type: argon2.argon2id });

function invalidCredentials(): never {
  throw new HttpError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
}

function invalidRefreshToken(): never {
  throw new HttpError(401, 'Invalid or expired refresh token', 'UNAUTHORIZED');
}

function newSessionData(meta: RequestMeta) {
  const refreshToken = generateRefreshToken();
  const expiresAt = refreshExpiresAt();
  return {
    refreshToken,
    expiresAt,
    data: {
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 255),
    },
  };
}

export async function register(input: RegisterInput, meta: RequestMeta): Promise<AuthResult> {
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  const session = newSessionData(meta);

  let user: User;
  try {
    user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        role: input.role,
        timezone: input.timezone,
        sessions: { create: session.data },
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new HttpError(409, 'Email is already registered', 'EMAIL_TAKEN');
    }
    throw e;
  }

  const accessToken = await signAccessToken({ id: user.id, role: user.role });

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: session.refreshToken,
    refreshExpiresAt: session.expiresAt,
  };
}

export async function login(input: LoginInput, meta: RequestMeta): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  const isValid = await argon2.verify(user ? user.passwordHash : await dummyHash, input.password);

  if (!user || !isValid) throw invalidCredentials();

  const session = newSessionData(meta);
  await prisma.session.create({ data: { userId: user.id, ...session.data } });

  const accessToken = await signAccessToken({ id: user.id, role: user.role });

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: session.refreshToken,
    refreshExpiresAt: session.expiresAt,
  };
}

export async function logout(refreshToken: string): Promise<void> {
  const hash = hashRefreshToken(refreshToken);

  await prisma.session.deleteMany({
    where: {
      OR: [{ refreshTokenHash: hash }, { previousRefreshTokenHash: hash }],
    },
  });
}

export async function logoutAll(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');

  return toPublicUser(user);
}

export async function refresh(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}> {
  const hash = hashRefreshToken(refreshToken);

  const session = await prisma.session.findFirst({
    where: {
      OR: [{ refreshTokenHash: hash }, { previousRefreshTokenHash: hash }],
    },
    include: {
      user: { select: { id: true, role: true } },
    },
  });

  if (!session) {
    invalidRefreshToken();
  }

  if (session.refreshTokenHash !== hash) {
    await prisma.session.deleteMany({
      where: { id: session.id },
    });

    invalidRefreshToken();
  }

  if (session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({
      where: { id: session.id },
    });

    invalidRefreshToken();
  }

  const newRefreshToken = generateRefreshToken();
  const newHash = hashRefreshToken(newRefreshToken);
  const newExpiresAt = refreshExpiresAt();

  const updated = await prisma.session.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: hash,
    },
    data: {
      previousRefreshTokenHash: hash,
      refreshTokenHash: newHash,
      expiresAt: newExpiresAt,
    },
  });

  if (updated.count !== 1) {
    invalidRefreshToken();
  }

  const accessToken = await signAccessToken({
    id: session.user.id,
    role: session.user.role,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
    refreshExpiresAt: newExpiresAt,
  };
}
