"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, CalendarDays, Layers, Pencil } from "lucide-react";
import { useAuth } from "@/features/auth";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { Badge, Button, Card, CardContent } from "@/features/admin/shadcn";
import { fetchCourse } from "../api/courses-api";
import { fetchCourseModules } from "../api/course-content-api";
import { AdminPageLayout } from "./AdminPageLayout";
import { DetailSection, EmptyNote, InfoRow, StatChip } from "./AdminDetailParts";
import { formatAdminDate } from "../lib/user-store";
import type { ManagedCourse, ManagedModule } from "@/shared/types";

type Props = { courseId: string };

export function CourseDetail({ courseId }: Props) {
  const { token } = useAuth();
  const [course, setCourse] = useState<ManagedCourse | null>(null);
  const [modules, setModules] = useState<ManagedModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Please log in again to view this course.");
      return;
    }
    setLoading(true);
    setError("");
    Promise.all([fetchCourse(token, courseId), fetchCourseModules(token, courseId, false)])
      .then(([nextCourse, nextModules]) => {
        setCourse(nextCourse);
        setModules(nextModules);
      })
      .catch((err) => {
        setCourse(null);
        setError(err instanceof Error ? err.message : "Failed to load course details.");
      })
      .finally(() => setLoading(false));
  }, [token, courseId]);

  if (loading) {
    return (
      <AdminPageLayout backHref="/admin/courses" backLabel="Back to courses">
        <PageLoader label="Loading course…" />
      </AdminPageLayout>
    );
  }

  if (error || !course) {
    return (
      <AdminPageLayout backHref="/admin/courses" backLabel="Back to courses">
        <Card className="py-0">
          <CardContent className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-destructive">{error || "Course not found."}</p>
            <Button className="mt-4" variant="outline" render={<Link href="/admin/courses" />}>
              Return to courses
            </Button>
          </CardContent>
        </Card>
      </AdminPageLayout>
    );
  }

  const price = Number(course.price ?? 0);
  const subjects = course.subjects ?? [];

  return (
    <AdminPageLayout
      backHref="/admin/courses"
      backLabel="Back to courses"
      actions={
        <>
          <Button variant="outline" render={<Link href={`/admin/courses/${course.id}/content`} />}>
            <Layers />
            Modules
          </Button>
          <Button variant="outline" render={<Link href={`/admin/courses/${course.id}/edit`} />}>
            <Pencil />
            Edit course
          </Button>
        </>
      }
    >
      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <CardContent className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
              {course.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={course.coverImage} alt="" className="size-full object-cover" />
              ) : (
                <BookOpen className="size-7" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight">{course.title}</h1>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">
                {course.lecturer?.name || course.code || course.slug}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    price > 0
                      ? "border-sky-200 bg-sky-50 font-normal text-sky-700"
                      : "border-slate-200 bg-slate-50 font-normal text-slate-700"
                  }
                >
                  {price > 0 ? `$${price.toFixed(2)}` : "Free"}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    course.status === "published"
                      ? "border-emerald-200 bg-emerald-50 font-normal text-emerald-700"
                      : "border-amber-200 bg-amber-50 font-normal text-amber-700"
                  }
                >
                  {course.status === "published" ? "Published" : "Draft"}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatChip value={course.modulesCount ?? modules.length} label="modules" />
            <StatChip value={course.lessonsCount ?? 0} label="lessons" />
            <StatChip value={course.quizzesCount ?? 0} label="quizzes" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <DetailSection
          icon={<BookOpen className="size-4 text-muted-foreground" />}
          title="Profile"
          description="Catalog details for this course."
        >
          <CardContent className="px-5 py-1">
            <dl>
              <InfoRow label="Code" value={course.code || "—"} />
              <InfoRow label="Slug" value={course.slug} />
              <InfoRow label="Level" value={course.level || "—"} />
              <InfoRow label="Price" value={price > 0 ? `$${price.toFixed(2)}` : "Free"} />
              <InfoRow label="Lecturer" value={course.lecturer?.name || "—"} />
              <InfoRow
                label="Subjects"
                value={subjects.length ? subjects.map((item) => item.name).join(", ") : "—"}
              />
              <InfoRow label="Summary" value={course.shortDescription || "—"} />
              <InfoRow
                label="Created"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-muted-foreground" />
                    {formatAdminDate(course.createdAt)}
                  </span>
                }
              />
              <InfoRow label="Last updated" value={formatAdminDate(course.updatedAt)} />
            </dl>
          </CardContent>
        </DetailSection>

        <DetailSection
          icon={<Layers className="size-4 text-muted-foreground" />}
          title="Modules"
          description="Lessons and quizzes inside this course."
        >
          {modules.length === 0 ? (
            <EmptyNote>No modules yet. Add them from course content.</EmptyNote>
          ) : (
            <ul className="divide-y">
              {modules.map((module, index) => (
                <li key={module.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="font-medium leading-tight">
                      {index + 1}. {module.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {module.lessonsCount ?? module.lessons?.length ?? 0} lessons ·{" "}
                      {module.quizzesCount ?? module.quizzes?.length ?? 0} quizzes
                    </p>
                  </div>
                  <Badge variant="outline" className="font-normal capitalize">
                    {module.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </DetailSection>
      </div>
    </AdminPageLayout>
  );
}
