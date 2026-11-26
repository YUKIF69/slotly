import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(254);

const isValidTimeZone = (tz: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const registerSchema = z.object({
  email,
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(100),
  role: z.enum(['CLIENT', 'PROVIDER']).default('CLIENT'),
  timezone: z.string().refine(isValidTimeZone, 'Invalid IANA time zone').default('UTC'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(1024),
});

export const publicUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  name: z.string(),
  role: z.enum(['CLIENT', 'PROVIDER']),
  timezone: z.string(),
  createdAt: z.string().datetime(),
});

export const authResponseSchema = z.object({
  user: publicUserSchema,
  accessToken: z.string(),
});

export const meResponseSchema = z.object({
  user: publicUserSchema,
});

export const refreshResponseSchema = z.object({
  accessToken: z.string(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
