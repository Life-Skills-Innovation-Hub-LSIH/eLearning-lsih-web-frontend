"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireAuth, useAuth } from "@/features/auth";
import { ProgressBar } from "@/shared/components/ui/ProgressBar";
import { useLocale } from "@/shared/i18n/locale-context";
import {
  downloadCourseCertificatePdf,
  fetchCertificateStatus,
} from "@/features/learning/api/enrollment-api";

export default function MyCoursesPage() {
  return (
    <RequireAuth roles={["student", "admin"]}>
      <Content />
    </RequireAuth>
  );
}

function Content() {
  const { token, enrollmentRecords, ready, refreshEnrollments } = useAuth();
  const { t } = useLocale();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    if (!ready || !token) return;
    void refreshEnrollments().catch(() => undefined);
  }, [ready, token, refreshEnrollments]);

  async function onDownloadCertificate(
    courseId: string | number,
    courseSlug: string | undefined,
    courseTitle: string | undefined,
  ) {
    if (!token) return;
    const key = String(courseId);
    setDownloadingId(key);
    setDownloadError("");
    try {
      const target = courseSlug || courseId;
      const status = await fetchCertificateStatus(token, target);
      if (!status.eligible) {
        throw new Error(
          "Complete all lessons and pass every quiz to unlock your certificate.",
        );
      }
      await downloadCourseCertificatePdf(token, target, courseTitle);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Failed to download certificate.");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <main className="container-page py-10 sm:py-12">
      <h1 className="font-display text-3xl text-[var(--ink)] sm:text-4xl">{t("mine.title")}</h1>
      <p className="mt-2 max-w-xl text-[var(--muted)]">{t("mine.subtitle")}</p>

      {downloadError ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {downloadError}
        </div>
      ) : null}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {!ready ? (
          <div className="text-[var(--muted)] sm:col-span-2 xl:col-span-3">{t("mine.loading")}</div>
        ) : (
          <>
            {enrollmentRecords.map((item) => {
              const courseId = item.course?.id ?? item.course_id;
              const title = item.course?.title ?? `Course #${item.course_id}`;
              const percent = item.progress?.percent ?? 0;
              const canDownload =
                item.certificate_eligible === true || item.status === "completed";
              const lessonLine = t("mine.lessons")
                .replace("{done}", String(item.progress?.completed_lessons ?? 0))
                .replace("{total}", String(item.progress?.total_lessons ?? 0));
              const quizLine =
                (item.progress?.total_quizzes ?? 0) > 0
                  ? t("mine.quizzes")
                      .replace("{done}", String(item.progress?.passed_quizzes ?? 0))
                      .replace("{total}", String(item.progress?.total_quizzes ?? 0))
                  : "";

              return (
                <article
                  key={String(item.id)}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
                >
                  <Link href={`/learn/${item.course?.slug ?? item.course_id}`} className="block">
                    {item.course?.cover_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.course.cover_image}
                        alt=""
                        className="h-40 w-full object-cover"
                      />
                    ) : (
                      <div className="h-40 bg-gradient-to-br from-[#054da1] to-[#0a6bc7]" />
                    )}
                    <div className="px-4 pb-1 pt-4">
                      <h2 className="line-clamp-2 font-display text-xl leading-snug text-[var(--ink)]">
                        {title}
                      </h2>
                      <div className="mt-4">
                        <ProgressBar value={percent} label={t("learn.progress")} />
                      </div>
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        {lessonLine}
                        {quizLine ? ` · ${quizLine}` : ""}
                      </p>
                    </div>
                  </Link>

                  <div className="mt-auto flex flex-wrap items-center gap-3 px-4 pb-4 pt-3">
                    <Link
                      href={`/learn/${item.course?.slug ?? item.course_id}`}
                      className="btn btn-primary px-4 py-2 text-sm"
                    >
                      {t("mine.continue")}
                    </Link>
                    {canDownload ? (
                      <button
                        type="button"
                        className="text-sm font-semibold text-[var(--brand)] disabled:opacity-60"
                        disabled={downloadingId === String(courseId)}
                        onClick={() =>
                          void onDownloadCertificate(
                            courseId,
                            item.course?.slug,
                            item.course?.title,
                          )
                        }
                      >
                        {downloadingId === String(courseId)
                          ? t("mine.certPreparing")
                          : t("mine.certDownload")}
                      </button>
                    ) : (
                      <p className="text-xs text-[var(--muted)]">{t("mine.certLocked")}</p>
                    )}
                  </div>
                </article>
              );
            })}
            {enrollmentRecords.length === 0 ? (
              <div className="space-y-3 rounded-2xl border border-[var(--line)] px-8 py-10 text-center sm:col-span-2 xl:col-span-3">
                <p className="font-display text-xl text-[var(--ink)]">{t("mine.empty")}</p>
                <Link href="/courses" className="btn btn-primary">
                  {t("mine.browse")}
                </Link>
              </div>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
