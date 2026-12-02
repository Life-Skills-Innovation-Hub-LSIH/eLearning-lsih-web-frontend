"use client";

import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CalendarRange,
  CircleCheck,
  ClipboardCheck,
  GraduationCap,
  ListChecks,
  Percent,
  Timer,
  Users,
} from "lucide-react";
import { useAuth } from "@/features/auth";
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/features/admin/shadcn";
import { AdminPageLayout } from "@/features/admin/components/AdminPageLayout";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import {
  fetchAdminLearningReport,
  type AdminLearningReport,
} from "@/features/admin/api/reports-api";

function percent(value: number | null | undefined) {
  return value == null ? "N/A" : `${value}%`;
}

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

  const cards = [
    { label: "Students", value: data?.students ?? 0, icon: Users },
    { label: "Published courses", value: data?.published_courses ?? 0, icon: BookOpen },
    { label: "Enrollments", value: data?.enrollments ?? 0, icon: GraduationCap },
    { label: "Completed", value: data?.completed_enrollments ?? 0, icon: CircleCheck },
    { label: "Completion rate", value: percent(data?.course_completion_rate ?? 0), icon: Percent },
    { label: "Lessons finished", value: data?.lessons_completed ?? 0, icon: ListChecks },
    { label: "Average quiz score", value: percent(data?.average_quiz_score), icon: ClipboardCheck },
    { label: "Active this week", value: data?.active_learners_7d ?? 0, icon: Timer },
    { label: "Active in 30 days", value: data?.active_learners_30d ?? 0, icon: CalendarRange },
    { label: "Quiz pass rate", value: percent(data?.quiz_pass_rate), icon: ClipboardCheck },
    { label: "Certificates", value: data?.certificates ?? 0, icon: Award },
    { label: "Still studying", value: data?.in_progress ?? 0, icon: GraduationCap },
  ];

  return (
    <AdminPageLayout>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-[var(--admin-border)] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--admin-muted)]">{item.label}</p>
                  <p className="mt-2 text-xl font-semibold text-[var(--admin-text)]">
                    {loading ? "…" : item.value}
                  </p>
                </div>
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[var(--admin-brand-soft)] text-[var(--admin-brand)]">
                  <Icon className="size-4" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <div className="border-b px-4 py-4">
          <h2 className="text-base font-semibold text-foreground">Courses</h2>
          <p className="text-sm text-muted-foreground">
            {loading ? "…" : `${data?.courses.length ?? 0} published courses`}
          </p>
        </div>

        {error ? (
          <div className="border-b border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4">Course</TableHead>
              <TableHead className="px-4">Enrollments</TableHead>
              <TableHead className="px-4">Finished</TableHead>
              <TableHead className="px-4">Completion</TableHead>
              <TableHead className="px-4">Lessons done</TableHead>
              <TableHead className="px-4">Quiz attempts</TableHead>
              <TableHead className="px-4">Avg. score</TableHead>
              <TableHead className="px-4">Pass rate</TableHead>
              <TableHead className="px-4">Certificates</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="px-4 py-8">
                  <PageLoader compact label="Loading report…" />
                </TableCell>
              </TableRow>
            ) : (data?.courses.length ?? 0) === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="px-4 py-16 text-center text-muted-foreground">
                  No published courses yet.
                </TableCell>
              </TableRow>
            ) : (
              data!.courses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="px-4 py-2.5 font-medium text-foreground">{course.title}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{course.enrollments}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{course.completed}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{percent(course.completion_rate)}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{course.lessons_completed}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{course.quiz_attempts}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{percent(course.average_quiz_score)}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{percent(course.quiz_pass_rate)}</TableCell>
                  <TableCell className="px-4 py-2.5 text-foreground">{course.certificates}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </AdminPageLayout>
  );
}
