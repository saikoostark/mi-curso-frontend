"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import { Dialog } from "@/components/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { uploadErrorMessage, uploadMediaFile } from "@/components/media-upload";
import { PasswordInput } from "@/components/form-field";
import { Field, btn, cardCls, inputCls } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

export default function ProfilePage() {
  const { user, refreshUser, logout } = useSession();
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
    phone: user?.phone ?? "",
    bio: user?.bio ?? "",
  });
  const [avatarOverride, setAvatarOverride] = useState<string | null | undefined>(
    undefined,
  );
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmAvatarRemove, setConfirmAvatarRemove] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [deleteErrors, setDeleteErrors] = useState<FieldErrors>({});

  if (!user) {
    return null;
  }

  const avatarUrl =
    avatarOverride === undefined ? user.avatarUrl : avatarOverride;
  const initials = (user.firstName ?? user.username).slice(0, 1).toUpperCase();

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.updateProfile({
        firstName: form.firstName || null,
        lastName: form.lastName || null,
        phone: form.phone || null,
        bio: form.bio || null,
      });
      await refreshUser();
      setErrors({});
      toast.success("Profile updated.");
    } catch (err) {
      setErrors(reportApiError(err, "Save failed."));
    } finally {
      setBusy(false);
    }
  }

  async function saveAvatar(blob: Blob) {
    setAvatarBusy(true);
    try {
      const asset = await uploadMediaFile(
        new File([blob], "avatar.jpg", { type: "image/jpeg" }),
      );
      await api.updateProfile({ avatarUrl: asset.publicUrl ?? null });
      await refreshUser();
      setAvatarOverride(asset.publicUrl ?? null);
      setCropFile(null);
      toast.success("Photo updated.");
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      await api.updateProfile({ avatarUrl: null });
      await refreshUser();
      setAvatarOverride(null);
      toast.success("Photo removed.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not remove.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await api.deleteAccount(deletePassword);
      toast.success("Account deleted. You can recover it any time by email.");
      await logout();
      router.replace("/auth/recover-account");
    } catch (err) {
      setDeleteErrors(reportApiError(err, "Delete failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Profile
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Signed in as{" "}
        <span className="font-bold text-[var(--text)]">{user.email}</span>
        {user.emailVerified ? "" : " (email not verified yet)"}
      </p>

      <form onSubmit={save} className={`${cardCls} mt-8 space-y-5 p-8`}>
        <div className="flex flex-wrap items-center gap-5">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface)]">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--accent)]">
                {initials}
              </span>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setCropFile(file);
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                className={btn("secondary", "px-4 py-1.5 text-xs")}
                disabled={avatarBusy}
                onClick={() => avatarInputRef.current?.click()}
              >
                {avatarUrl ? "Change photo" : "Upload photo"}
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  className={btn("ghost", "px-3 py-1.5 text-xs text-red-500")}
                  disabled={avatarBusy}
                  onClick={() => setConfirmAvatarRemove(true)}
                >
                  Remove
                </button>
              ) : null}
            </div>
            <p className="text-xs text-[var(--muted)]">
              JPG or PNG. You can zoom and position the square after choosing
              the file.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.firstName}>
            <input
              className={inputCls}
              value={form.firstName}
              onChange={(e) => set("firstName")(e.target.value)}
              aria-invalid={errors.firstName ? true : undefined}
            />
          </Field>
          <Field label="Last name" error={errors.lastName}>
            <input
              className={inputCls}
              value={form.lastName}
              onChange={(e) => set("lastName")(e.target.value)}
              aria-invalid={errors.lastName ? true : undefined}
            />
          </Field>
        </div>
        <Field label="Phone" error={errors.phone}>
          <input
            className={inputCls}
            value={form.phone}
            onChange={(e) => set("phone")(e.target.value)}
            aria-invalid={errors.phone ? true : undefined}
          />
        </Field>
        <Field label="Bio" error={errors.bio}>
          <textarea
            className={`${inputCls} min-h-28`}
            value={form.bio}
            onChange={(e) => set("bio")(e.target.value)}
            aria-invalid={errors.bio ? true : undefined}
          />
        </Field>
        <button className={btn("primary")} disabled={busy || avatarBusy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>

      <div className="mt-8 rounded-2xl border border-red-500/30 p-6">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-red-500">
          Danger zone
        </h2>
        <button
          className={btn("danger", "mt-4")}
          onClick={() => {
            setDeleteErrors({});
            setDeleteOpen(true);
          }}
        >
          Delete my account
        </button>
      </div>

      {cropFile ? (
        <ImageCropDialog
          file={cropFile}
          busy={avatarBusy}
          onCancel={() => setCropFile(null)}
          onCropped={(blob) => void saveAvatar(blob)}
        />
      ) : null}

      <Dialog
        open={deleteOpen}
        title="Confirm account deletion"
        onClose={() => setDeleteOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!deletePassword) {
              setDeleteErrors({ password: "Enter your password." });
              return;
            }
            void confirmDelete();
          }}
          className="space-y-4"
        >
          <Field label="Your password, to confirm" error={deleteErrors.password}>
            <PasswordInput
              id="deletePassword"
              error={deleteErrors.password}
              value={deletePassword}
              onChange={(e) => {
                setDeletePassword(e.target.value);
                setDeleteErrors((prev) => ({ ...prev, password: "" }));
              }}
              required
              autoComplete="current-password"
            />
          </Field>
          <button className={btn("danger", "w-full")} disabled={busy}>
            {busy ? "Deleting…" : "Delete account"}
          </button>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmAvatarRemove}
        title="Remove your photo?"
        description="Your profile picture will be cleared and the initial avatar shown instead."
        confirmLabel="Remove"
        busy={avatarBusy}
        onConfirm={() => {
          setConfirmAvatarRemove(false);
          void removeAvatar();
        }}
        onClose={() => setConfirmAvatarRemove(false)}
      />
    </div>
  );
}
