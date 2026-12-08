import { z } from 'zod';

const password = z.string().min(8).max(72)
  .refine((s) => Buffer.byteLength(s) <= 72, 'Contraseña demasiado larga');
const email = z.email().trim().toLowerCase().max(254);

export const registerSchema = z.object({
  name: z.string().trim().max(100).default(''),
  email,
  password,
});
export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password,
});