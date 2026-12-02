"use client";

import { Languages } from "lucide-react";
import { useLocale } from "./locale-context";

export function LocaleSwitch() {
  const { locale, toggleLocale } = useLocale();

  return (
    <button
      type="button"
      onClick={toggleLocale}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 text-sm font-semibold text-[var(--ink)] shadow-sm transition hover:border-[var(--brand)]/30 hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
      aria-label="Toggle language"
      title={locale === "km" ? "English" : "ខ្មែរ"}
    >
      <Languages className="h-4 w-4" />
      {locale === "km" ? "EN" : "ខ្មែរ"}
    </button>
  );
}
