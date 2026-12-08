import { z } from "zod";

/**
 * Client-side auth validation. Mirrors the backend rules in
 * `src/identity/auth/registration/dto/register.dto.ts` so a form submission
 * fails inline before it ever reaches the API.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME = /^[a-z0-9_.-]{3,30}$/i;

export const passwordMinLength = 10;

export const loginSchema = z.object({
  identifier: z
    .string()
    .refine((value) => value.trim().length > 0, "Enter your email or username."),
  password: z.string().min(1, "Enter your password."),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: z
      .string()
      .refine((value) => EMAIL.test(value.trim()), "Enter a valid email address."),
    username: z
      .string()
      .refine(
        (value) => USERNAME.test(value.trim()),
        "3–30 characters: lowercase letters, numbers, _ , - or .",
      ),
    password: z
      .string()
      .min(
        passwordMinLength,
        `Use at least ${passwordMinLength} characters.`,
      ),
    passwordConfirm: z.string().min(1, "Repeat your password."),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Passwords don’t match.",
  });

export type RegisterValues = z.infer<typeof registerSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(
        passwordMinLength,
        `Use at least ${passwordMinLength} characters.`,
      ),
    passwordConfirm: z.string().min(1, "Repeat your password."),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Passwords don’t match.",
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
