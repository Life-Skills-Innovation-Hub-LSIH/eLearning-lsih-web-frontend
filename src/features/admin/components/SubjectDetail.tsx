"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookMarked, BookOpen, CalendarDays, Pencil, UserRound } from "lucide-react";
import { useAuth } from "@/features/auth";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { Badge, Button, Card, CardContent } from "@/features/admin/shadcn";
import { fetchCourses } from "../api/courses-api";
import { fetchLecturers } from "../api/lecturers-api";
import { fetchSubject } from "../api/subjects-api";
import { AdminPageLayout } from "./AdminPageLayout";
import { DetailSection, EmptyNote, InfoRow, StatChip } from "./AdminDetailParts";
import { formatAdminDate } from "../lib/user-store";
import type { Lecturer, ManagedCourse, Subject } from "@/shared/types";

type Props = { subjectId: string };

export function SubjectDetail({ subjectId }: Props) {
  const { token } = useAuth();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Please log in again to view this subject.");
      return;
    }
    setLoading(true);
    setError("");
    Promise.all([
      fetchSubject(token, subjectId),
      fetchCourses(token, { subjectId }),
      fetchLecturers(token, { subjectId }),
    ])
      .then(([nextSubject, nextCourses, nextLecturers]) => {
        setSubject(nextSubject);
        setCourses(nextCourses);
        setLecturers(nextLecturers);
      })
      .catch((err) => {
        setSubject(null);
        setError(err instanceof Error ? err.message : "Failed to load subject details.");
      })
      .finally(() => setLoading(false));
  }, [token, subjectId]);

  if (loading) {
    return (
      <AdminPageLayout backHref="/admin/subjects" backLabel="Back to subjects">
        <PageLoader label="Loading subject…" />
      </AdminPageLayout>
    );
  }

  if (error || !subject) {
    return (
      <AdminPageLayout backHref="/admin/subjects" backLabel="Back to subjects">
        <Card className="py-0">
          <CardContent className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-destructive">{error || "Subject not found."}</p>
            <Button className="mt-4" variant="outline" render={<Link href="/admin/subjects" />}>
              Return to subjects
            </Button>
          </CardContent>
        </Card>
      </AdminPageLayout>
    );
  }

  return (
    <AdminPageLayout
      backHref="/admin/subjects"
      backLabel="Back to subjects"
      actions={
        <Button variant="outline" render={<Link href={`/admin/subjects/${subject.id}/edit`} />}>
          <Pencil />
          Edit subject
        </Button>
      }
    >
      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <CardContent className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
              {subject.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={subject.icon} alt="" className="size-full object-cover" />
              ) : (
                <BookMarked className="size-7" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight">{subject.name}</h1>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{subject.slug}</p>
              <div className="mt-2">
                <StatusPill active={subject.status === "active"} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatChip value={courses.length} label="courses" />
            <StatChip value={lecturers.length} label="lecturers" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <DetailSection
          icon={<BookMarked className="size-4 text-muted-foreground" />}
          title="Profile"
          description="How this subject is listed."
        >
          <CardContent className="px-5 py-1">
            <dl>
              <InfoRow label="Code" value={subject.code || "—"} />
              <InfoRow label="Slug" value={subject.slug} />
              <InfoRow label="Status" value={subject.status === "active" ? "Active" : "Inactive"} />
              <InfoRow label="Description" value={subject.description || "—"} />
              <InfoRow
                label="Created"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-muted-foreground" />
                    {formatAdminDate(subject.createdAt)}
                  </span>
                }
              />
              <InfoRow label="Last updated" value={formatAdminDate(subject.updatedAt)} />
            </dl>
          </CardContent>
        </DetailSection>

        <div className="space-y-6">
          <DetailSection
            icon={<BookOpen className="size-4 text-muted-foreground" />}
            title="Courses"
            description="Courses filed under this subject."
          >
            {courses.length === 0 ? (
              <EmptyNote>No courses in this subject yet.</EmptyNote>
            ) : (
              <ul className="divide-y">
                {courses.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={`/admin/courses/${course.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <p className="font-medium leading-tight">{course.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {course.code || course.slug}
                          {course.lecturer ? ` · ${course.lecturer.name}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className="font-normal capitalize">
                        {course.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DetailSection>

          <DetailSection
            icon={<UserRound className="size-4 text-muted-foreground" />}
            title="Lecturers"
            description="Lecturers linked to this subject."
          >
            {lecturers.length === 0 ? (
              <EmptyNote>No lecturers linked yet.</EmptyNote>
            ) : (
              <ul className="divide-y">
                {lecturers.map((lecturer) => (
                  <li key={lecturer.id}>
                    <Link
                      href={`/admin/lecturers/${lecturer.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <p className="font-medium leading-tight">{lecturer.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {lecturer.title || lecturer.email || lecturer.slug}
                        </p>
                      </div>
                      <Badge variant="outline" className="font-normal capitalize">
                        {lecturer.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DetailSection>
        </div>
      </div>
    </AdminPageLayout>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <Badge
      variant="outline"
      className={
        active
          ? "border-emerald-200 bg-emerald-50 font-normal text-emerald-700"
          : "border-border bg-muted font-normal text-muted-foreground"
      }
    >
      {active ? "Active" : "Inactive"}
    </Badge>
  );
}
