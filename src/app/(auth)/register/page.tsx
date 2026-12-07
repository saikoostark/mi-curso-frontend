"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { apiFieldErrors } from "@/lib/form-errors";
import { useSession } from "@/lib/auth/session";
import {
  passwordMinLength,
  registerSchema,
  type RegisterValues,
} from "@/lib/auth/schemas";
import { FormAlert, FormField, PasswordField } from "@/components/form-field";
import { btn, cardCls, inputCls } from "@/lib/ui";

export default function RegisterPage() {
  const { login } = useSession();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: {
      email: "",
      username: "",
      password: "",
      passwordConfirm: "",
    },
  });

  async function submit(values: RegisterValues) {
    setFormError(null);
    const email = values.email.trim().toLowerCase();
    const username = values.username.trim().toLowerCase();
    try {
      await api.register({
        email,
        username,
        password: values.password,
        passwordConfirm: values.passwordConfirm,
      });
      toast.success("Account created — check your inbox to verify your email.");
      try {
        await login(email, values.password);
        router.replace("/");
      } catch {
        router.replace("/login");
      }
    } catch (err) {
      const fields = apiFieldErrors(err);
      const messages = Object.values(fields);
      const names = ["email", "username", "password", "passwordConfirm"] as const;
      for (const field of names) {
        if (fields[field]) {
          setError(field, { message: fields[field] });
        }
      }
      if (messages.length > 0) {
        toast.error(messages.join(" · "));
      } else {
        setFormError(
          err instanceof ApiError ? err.message : "Registration failed.",
        );
      }
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        One account to learn, publish and pay — no gatekeeper.
      </p>
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="mt-6 space-y-4"
      >
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <FormField id="email" label="Email" error={errors.email?.message}>
          <input
            id="email"
            {...register("email")}
            type="email"
            inputMode="email"
            className={`${inputCls} aria-invalid:border-red-500/70`}
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
        </FormField>
        <FormField
          id="username"
          label="Username"
          error={errors.username?.message}
          hint="This is how you sign in and how your courses are credited."
        >
          <input
            id="username"
            {...register("username")}
            className={`${inputCls} aria-invalid:border-red-500/70`}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={
              errors.username ? "username-error" : "username-hint"
            }
          />
        </FormField>
        <PasswordField
          id="password"
          label="Password"
          error={errors.password?.message}
          hint={`At least ${passwordMinLength} characters.`}
          field={register("password")}
          autoComplete="new-password"
        />
        <PasswordField
          id="passwordConfirm"
          label="Confirm password"
          error={errors.passwordConfirm?.message}
          field={register("passwordConfirm")}
          autoComplete="new-password"
        />
        <button
          className={btn("primary", "w-full")}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-sm text-[var(--muted)]">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-[var(--accent)]">
          Sign in
        </Link>
      </p>
    </div>
  );
}
