import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters long.')
  .regex(/[a-z]/, 'Password must include a lowercase letter.')
  .regex(/[A-Z]/, 'Password must include an uppercase letter.')
  .regex(/[0-9]/, 'Password must include a digit.');

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Enter your email or username.'),
  password: z.string().min(1, 'Enter your password.'),
});

export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Enter a valid email address.'),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9_.-]{3,30}$/,
        'Username must be 3-30 characters (a-z, 0-9, "_", "-", ".").',
      ),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'Passwords do not match.',
    path: ['passwordConfirm'],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Enter your email or username.'),
});

export const recoverAccountSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Missing reset token.'),
    newPassword: passwordSchema,
    passwordConfirm: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.passwordConfirm, {
    message: 'Passwords do not match.',
    path: ['passwordConfirm'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: passwordSchema,
    passwordConfirm: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.passwordConfirm, {
    message: 'Passwords do not match.',
    path: ['passwordConfirm'],
  });

export const profileSchema = z.object({
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().max(2048).optional(),
});

export const changeEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type RecoverAccountInput = z.infer<typeof recoverAccountSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must be 3-120 characters (a-z, 0-9, single hyphens).',
  )
  .min(3)
  .max(120);

export const courseSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: slugSchema,
  description: z.string().trim().max(10000).optional(),
  priceDollars: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a price like 49 or 49.99.')
    .optional(),
  visibility: z.enum(['public', 'private']).optional(),
  catalogIds: z.array(z.string()).optional(),
});

export type CourseFormInput = z.infer<typeof courseSchema>;

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_.-]{3,30}$/,
    'Username must be 3-30 characters (a-z, 0-9, "_", "-", ".").',
  );

export const adminCreateUserSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    username: usernameSchema,
    password: passwordSchema,
    passwordConfirm: z.string().min(1, 'Confirm the password.'),
    firstName: z.string().max(100).optional(),
    lastName: z.string().max(100).optional(),
    phone: z.string().max(20).optional(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'Passwords do not match.',
    path: ['passwordConfirm'],
  });

export const adminUpdateUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  username: usernameSchema,
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().max(2048).optional(),
});

export const groupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(50),
  description: z.string().trim().max(255).optional(),
});

export const catalogSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional(),
  parentId: z.string().uuid().optional(),
});

export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export type GroupInput = z.infer<typeof groupSchema>;
export type CatalogInput = z.infer<typeof catalogSchema>;
