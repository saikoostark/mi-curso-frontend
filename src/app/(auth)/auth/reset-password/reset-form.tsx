"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { apiFieldErrors } from "@/lib/form-errors";
import {
  passwordMinLength,
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/lib/auth/schemas";
import { FormAlert, PasswordField } from "@/components/form-field";
import { btn, cardCls } from "@/lib/ui";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onTouched",
    defaultValues: { password: "", passwordConfirm: "" },
  });

  async function submit(values: ResetPasswordValues) {
    setFormError(null);
    if (!token) {
      setFormError("Missing reset token — open the link from your email.");
      return;
    }
    try {
      await api.resetPassword({
        token,
        newPassword: values.password,
        passwordConfirm: values.passwordConfirm,
      });
      toast.success("Password updated — sign in with your new password.");
      router.replace("/login");
    } catch (err) {
      const fields = apiFieldErrors(err, { newPassword: "password" });
      const messages = Object.values(fields);
      for (const field of ["password", "passwordConfirm"] as const) {
        if (fields[field]) {
          setError(field, { message: fields[field] });
        }
      }
      if (messages.length > 0) {
        toast.error(messages.join(" · "));
      } else {
        setFormError(
          err instanceof ApiError ? err.message : "Reset failed.",
        );
      }
    }
  }

  return (
    <div className={`${cardCls} p-8`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Choose a new password
      </h1>
      {!token ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          No reset token in this link. Request a new one from the{" "}
          <Link
            href="/auth/forgot-password"
            className="font-bold text-[var(--accent)]"
          >
            forgot-password page
          </Link>
          .
        </p>
      ) : (
        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="mt-6 space-y-4"
        >
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <PasswordField
            id="password"
            label="New password"
            error={errors.password?.message}
            hint={`At least ${passwordMinLength} characters.`}
            field={register("password")}
            autoComplete="new-password"
          />
          <PasswordField
            id="passwordConfirm"
            label="Confirm new password"
            error={errors.passwordConfirm?.message}
            field={register("passwordConfirm")}
            autoComplete="new-password"
          />
          <button
            className={btn("primary", "w-full")}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm text-[var(--muted)]">
        <Link href="/login" className="font-bold text-[var(--accent)]">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
