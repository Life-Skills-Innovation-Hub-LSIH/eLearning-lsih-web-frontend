"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { hasActiveSubscription, RequireAuth, useAuth } from "@/features/auth";
import { BakongCheckoutDialog } from "@/features/learning/components/BakongCheckout";
import {
  fetchBillingPlan,
  startSubscriptionCheckout,
  type BakongCheckout,
} from "@/features/learning/api/enrollment-api";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { ApiError } from "@/shared/api/client";
import { useLocale } from "@/shared/i18n/locale-context";

export default function SubscribePage() {
  return (
    <RequireAuth roles={["student", "admin"]}>
      <Suspense fallback={<PageLoader label="Loading subscribe…" />}>
        <SubscribeContent />
      </Suspense>
    </RequireAuth>
  );
}

function SubscribeContent() {
  const { user, token, refreshUser } = useAuth();
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/courses";
  const subscribed = hasActiveSubscription(user);
  const [price, setPrice] = useState(0.01);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState<BakongCheckout | null>(null);

  useEffect(() => {
    void fetchBillingPlan()
      .then((plan) => setPrice(plan.monthly_price))
      .catch(() => setPrice(0.01))
      .finally(() => setLoading(false));
  }, []);

  async function openCheckout(coupon?: string) {
    if (!token) return;
    setPaying(true);
    setError("");
    try {
      const session = await startSubscriptionCheckout(token, coupon);
      if ((session.status === "paid" || session.paid) && !session.id) {
        await refreshUser();
        router.push(next);
        return;
      }
      setCheckout(session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("subscribe.error"));
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return <PageLoader label={t("subscribe.loading")} />;
  }

  const benefits = [
    t("subscribe.benefitCourses"),
    t("subscribe.benefitLessons"),
    t("subscribe.benefitCert"),
    t("subscribe.benefitCoupon"),
  ];

  return (
    <main className="container-page py-12">
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-white p-8 shadow-[0_12px_32px_rgba(15,23,42,0.06)]">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
          {t("subscribe.eyebrow")}
        </p>
        <h1 className="mt-2 font-display text-3xl text-[var(--ink)]">{t("subscribe.title")}</h1>
        <p className="mt-3 text-[var(--muted)]">{t("subscribe.subtitle")}</p>

        <div className="mt-6 rounded-2xl bg-[#f4f7fb] px-5 py-4">
          <p className="text-sm text-[var(--muted)]">{t("subscribe.priceLabel")}</p>
          <p className="mt-1 font-display text-4xl text-[var(--ink)]">${price.toFixed(2)}</p>
        </div>

        <ul className="mt-6 space-y-2 text-sm text-[var(--ink)]">
          {benefits.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
              {item}
            </li>
          ))}
        </ul>

        {subscribed ? (
          <div className="mt-8 space-y-3">
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {t("subscribe.active")}
            </p>
            <Link href={next} className="btn btn-primary w-full">
              {t("subscribe.continue")}
            </Link>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary mt-8 w-full"
            disabled={paying || !token}
            onClick={() => void openCheckout()}
          >
            {paying ? t("subscribe.paying") : t("subscribe.pay").replace("${price}", `$${price.toFixed(2)}`)}
          </button>
        )}

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      </div>

      {checkout?.id && token ? (
        <BakongCheckoutDialog
          token={token}
          checkout={checkout}
          summary={{
            title: t("subscribe.checkoutTitle"),
            listPrice: price,
            accessLabel: "1 month",
            included: [
              t("subscribe.includedCourses"),
              t("subscribe.includedLessons"),
              t("subscribe.includedCert"),
              t("subscribe.includedScan"),
            ],
            reviewHint: t("subscribe.checkoutReview"),
            paidHint: t("subscribe.checkoutPaid"),
            pendingHint: t("subscribe.checkoutPending"),
          }}
          onClose={() => setCheckout(null)}
          onRetry={() => startSubscriptionCheckout(token).then(setCheckout)}
          onApplyCoupon={(code) => startSubscriptionCheckout(token, code).then(setCheckout)}
          onPaid={() => {
            setCheckout(null);
            void refreshUser().then(() => router.push(next));
          }}
        />
      ) : null}
    </main>
  );
}
