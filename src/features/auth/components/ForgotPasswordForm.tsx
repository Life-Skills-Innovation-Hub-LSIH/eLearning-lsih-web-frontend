"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ApiError } from "@/shared/api/client";
import { useLocale } from "@/shared/i18n/locale-context";
import { requestPasswordReset } from "../api/auth-api";
import { AuthSplitLayout } from "./AuthSplitLayout";

export function ForgotPasswordForm() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const result = await requestPasswordReset(email.trim());
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the reset link.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout welcomeTitle={t("auth.forgotTitle")} welcomeSubtitle={t("auth.welcomeSubtitle")}>
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold text-[var(--brand)]">{t("auth.forgotTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{t("auth.forgotHint")}</p>
      </div>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block space-y-2 text-sm text-[var(--ink)]">
          <span className="font-semibold">{t("auth.email")}</span>
          <input
            className="input border-transparent bg-[#f3f6fb] font-normal"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@gmail.com"
            required
          />
        </label>
        {message ? <p className="text-sm text-[var(--ink)]">{message}</p> : null}
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button type="submit" className="btn btn-primary w-full !rounded-full" disabled={submitting}>
          {submitting ? t("auth.sending") : t("auth.sendLink")}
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
