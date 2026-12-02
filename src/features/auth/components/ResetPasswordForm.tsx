"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { ApiError } from "@/shared/api/client";
import { PasswordInput } from "@/shared/components/ui/PasswordInput";
import { useLocale } from "@/shared/i18n/locale-context";
import { resetPasswordWithApi } from "../api/auth-api";
import { AuthSplitLayout } from "./AuthSplitLayout";

export function ResetPasswordForm() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!email || !token) {
      setError("This reset link is invalid or expired.");
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordWithApi({ email, token, password, confirmPassword });
      router.push("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout welcomeTitle={t("auth.forgotTitle")} welcomeSubtitle={t("auth.welcomeSubtitle")}>
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold text-[var(--brand)]">{t("auth.newPassword")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{email}</p>
      </div>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block space-y-2 text-sm text-[var(--ink)]">
          <span className="font-semibold">{t("auth.newPassword")}</span>
          <PasswordInput
            inputClassName="input border-transparent bg-[#f3f6fb] font-normal"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />
        </label>
        <label className="block space-y-2 text-sm text-[var(--ink)]">
          <span className="font-semibold">{t("auth.confirmPassword")}</span>
          <PasswordInput
            inputClassName="input border-transparent bg-[#f3f6fb] font-normal"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={6}
            required
          />
        </label>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button type="submit" className="btn btn-primary w-full !rounded-full" disabled={submitting}>
          {submitting ? t("auth.resetting") : t("auth.reset")}
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-[var(--brand)] hover:underline">
          {t("auth.backLogin")}
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
