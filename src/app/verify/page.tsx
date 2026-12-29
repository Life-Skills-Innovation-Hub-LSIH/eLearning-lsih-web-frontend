"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { RequireAuth, useAuth } from "@/features/auth";
import { confirmEmailOtp, sendEmailOtp } from "@/features/auth/api/auth-api";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { hasCompletedOnboarding } from "@/features/onboarding/lib/onboarding-storage";
import { homePathForRole } from "@/features/auth";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { useLocale } from "@/shared/i18n/locale-context";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

let autoSendUserId: string | null = null;
let autoSendPromise: ReturnType<typeof sendEmailOtp> | null = null;
let autoSendCache: {
  userId: string;
  at: number;
  result: Awaited<ReturnType<typeof sendEmailOtp>>;
} | null = null;

function sendEmailOtpOnce(token: string, userId: string) {
  if (autoSendPromise && autoSendUserId === userId) {
    return autoSendPromise;
  }
  if (autoSendCache && autoSendCache.userId === userId && Date.now() - autoSendCache.at < 4000) {
    return Promise.resolve(autoSendCache.result);
  }
  autoSendUserId = userId;
  autoSendPromise = sendEmailOtp(token)
    .then((result) => {
      autoSendCache = { userId, at: Date.now(), result };
      return result;
    })
    .finally(() => {
      autoSendPromise = null;
    });
  return autoSendPromise;
}

export default function VerifyPage() {
  return (
    <RequireAuth roles={["student", "admin"]}>
      <VerifyContent />
    </RequireAuth>
  );
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  if (name.length <= 2) return `${name[0] ?? ""}*@${domain}`;
  return `${name.slice(0, 2)}***${name.slice(-1)}@${domain}`;
}

function VerifyContent() {
  const { user, token, refreshUser, logout } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const confirmingRef = useRef(false);
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [debugCode, setDebugCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const code = digits.join("");

  function nextPath() {
    if (!user) return "/login";
    if (user.role === "student" && !user.onboardingTrack && !hasCompletedOnboarding(user.id)) {
      return "/onboarding";
    }
    return homePathForRole(user.role);
  }

  useEffect(() => {
    if (user?.role === "admin" || user?.verified) {
      router.replace(nextPath());
    }
  }, [user, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(reuseInFlight = false) {
    if (!token || !user) return;
    setSending(true);
    setError("");
    try {
      const result = reuseInFlight
        ? await sendEmailOtpOnce(token, user.id)
        : await sendEmailOtp(token);
      setDebugCode(result.debug_code ?? "");
      setCooldown(RESEND_SECONDS);
      setDigits(Array(CODE_LENGTH).fill(""));
      inputsRef.current[0]?.focus();
    } catch {
      setError(t("verify.emailError"));
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (!token || !user || user.verified) return;
    void sendCode(true);
    // Send once when the verify page opens, including React Strict Mode remounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  async function confirmCode(nextCode: string) {
    if (!token || nextCode.length !== CODE_LENGTH || confirmingRef.current) return;
    confirmingRef.current = true;
    setBusy(true);
    setError("");
    try {
      await confirmEmailOtp(token, nextCode);
      await refreshUser();
      router.replace(nextPath());
    } catch (err) {
      setError(t("verify.codeError"));
      confirmingRef.current = false;
    } finally {
      setBusy(false);
    }
  }

  function applyDigits(nextDigits: string[]) {
    setDigits(nextDigits);
    const nextCode = nextDigits.join("");
    if (nextCode.length === CODE_LENGTH) {
      void confirmCode(nextCode);
    }
  }

  function updateDigit(index: number, value: string) {
    const next = value.replace(/\D/g, "");
    if (!next) {
      setDigits((current) => current.map((digit, i) => (i === index ? "" : digit)));
      return;
    }

    if (next.length > 1) {
      const pasted = next.slice(0, CODE_LENGTH).split("");
      const nextDigits = Array.from({ length: CODE_LENGTH }, (_, i) => pasted[i] ?? "");
      applyDigits(nextDigits);
      inputsRef.current[Math.min(pasted.length, CODE_LENGTH) - 1]?.focus();
      return;
    }

    const nextDigits = digits.map((digit, i) => (i === index ? next : digit));
    applyDigits(nextDigits);
    if (index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  async function onConfirm(event?: FormEvent) {
    event?.preventDefault();
    await confirmCode(code);
  }

  if (!user) {
    return <PageLoader label="Checking account…" />;
  }

  return (
    <AuthSplitLayout
      welcomeTitle={t("verify.welcomeTitle")}
      welcomeSubtitle={t("verify.welcomeSubtitle")}
    >
      <div className="rounded-[28px] border border-[var(--line)] bg-white px-5 py-8 shadow-[var(--shadow)] sm:px-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <Mail className="h-6 w-6" aria-hidden />
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold text-[var(--brand)]">
            {t("verify.title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {sending && !debugCode
              ? t("verify.sending")
              : t("verify.subtitle").replace("{email}", maskEmail(user.email))}
          </p>
        </div>

        <form onSubmit={(event) => void onConfirm(event)} className="mt-7 space-y-5">
          <fieldset>
            <legend className="mb-3 w-full text-center text-sm font-semibold text-[var(--ink)]">
              {t("verify.code")}
            </legend>
            <div className="flex justify-center gap-2 sm:gap-2.5">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputsRef.current[index] = element;
                  }}
                  className="h-12 w-10 rounded-xl border border-[var(--line)] bg-[#f8fafc] text-center text-lg font-semibold text-[var(--ink)] outline-none transition focus:border-[var(--brand)] focus:bg-white focus:ring-2 focus:ring-[var(--brand)]/20 sm:h-14 sm:w-12"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={CODE_LENGTH}
                  value={digit}
                  aria-label={`${t("verify.code")} ${index + 1}`}
                  disabled={busy}
                  onChange={(event) => updateDigit(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !digits[index] && index > 0) {
                      inputsRef.current[index - 1]?.focus();
                    }
                  }}
                  onPaste={(event) => {
                    event.preventDefault();
                    updateDigit(index, event.clipboardData.getData("text"));
                  }}
                />
              ))}
            </div>
          </fieldset>

          {debugCode ? (
            <p className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-center text-sm text-[var(--brand)]">
              {t("verify.localCode").replace("{code}", debugCode)}
            </p>
          ) : null}

          {error ? <p className="text-center text-sm text-red-700">{error}</p> : null}

          <button
            type="submit"
            className="btn btn-primary w-full !rounded-full uppercase tracking-wide"
            disabled={busy || sending || code.length !== CODE_LENGTH}
          >
            {busy ? t("verify.confirming") : t("verify.confirmEmail")}
          </button>
        </form>

        <div className="mt-6 space-y-3 text-center text-sm">
          <button
            type="button"
            className="font-semibold text-[var(--brand)] hover:underline disabled:text-[var(--muted)] disabled:no-underline"
            disabled={sending || cooldown > 0 || busy}
            onClick={() => void sendCode(false)}
          >
            {sending
              ? t("verify.sending")
              : cooldown > 0
                ? t("verify.resendIn").replace("{n}", String(cooldown))
                : t("verify.resend")}
          </button>
          <button
            type="button"
            className="block w-full font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
          >
            {t("verify.logout")}
          </button>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
