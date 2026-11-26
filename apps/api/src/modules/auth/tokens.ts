import { createHash, randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { Role } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

const payloadSchema = z.object({
  sub: z.string().min(1),
  role: z.nativeEnum(Role),
});

export type AccessPayload = { id: string; role: Role };

export function signAccessToken({ id, role }: AccessPayload): Promise<string> {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(env.ACCESS_TOKEN_TTL)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AccessPayload> {
  const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
  const parsed = payloadSchema.parse(payload);
  return { id: parsed.sub, role: parsed.role };
}

export const generateRefreshToken = () => randomBytes(32).toString('base64url');

export const hashRefreshToken = (token: string) => createHash('sha256').update(token).digest('hex');

export const refreshExpiresAt = () =>
  new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
