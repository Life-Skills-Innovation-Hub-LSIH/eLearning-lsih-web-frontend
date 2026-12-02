"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth";
import { Card } from "@/features/admin/shadcn";
import { AdminPageLayout } from "@/features/admin/components/AdminPageLayout";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import {
  fetchAdminLearningReport,
  type AdminLearningReport,
} from "@/features/admin/api/reports-api";

export default function AdminReportsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<AdminLearningReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void fetchAdminLearningReport(token)
      .then((report) => {
        if (!cancelled) setData(report);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the report.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const completion = data ? `${data.course_completion_rate}%` : "…";
  const quiz = data ? (data.average_quiz_score == null ? "—" : `${data.average_quiz_score}%`) : "…";
  const active = data ? String(data.active_learners_7d) : "…";

  const rows = data
    ? [
        {
          label: "Course completion rate",
          value: `${data.course_completion_rate}%`,
          detail: `${data.completed_enrollments} of ${data.enrollments} enrollments finished`,
        },
        {
          label: "Average quiz score",
          value: data.average_quiz_score == null ? "—" : `${data.average_quiz_score}%`,
          detail: `${data.quiz_attempts} quiz attempts`,
        },
        {
          label: "Active learners (7 days)",
          value: String(data.active_learners_7d),
          detail: "Students who opened a lesson or quiz this week",
        },
      ]
    : [];

  return (
    <AdminPageLayout>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : completion}</span>
          completion
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : quiz}</span>
          quiz score
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : active}</span>
          active this week
        </span>
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <div className="border-b px-4 py-4">
          <h2 className="text-base font-semibold text-foreground">Learning totals</h2>
          <p className="text-sm text-muted-foreground">Counts only. No student names.</p>
        </div>

        {error ? (
          <div className="border-b border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="px-4 py-8">
            <PageLoader compact label="Loading report…" />
          </div>
        ) : (
          <div className="divide-y">
            {rows.map((row) => (
              <div key={row.label} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{row.label}</p>
                  <p className="text-sm text-muted-foreground">{row.detail}</p>
                </div>
                <p className="text-2xl font-semibold tabular-nums text-foreground">{row.value}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </AdminPageLayout>
  );
}
