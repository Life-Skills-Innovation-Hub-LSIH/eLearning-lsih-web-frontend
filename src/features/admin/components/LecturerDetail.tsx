"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookMarked, BookOpen, CalendarDays, Mail, Pencil } from "lucide-react";
import { useAuth } from "@/features/auth";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { Badge, Button, Card, CardContent } from "@/features/admin/shadcn";
import { fetchCourses } from "../api/courses-api";
import { fetchLecturer } from "../api/lecturers-api";
import { AdminPageLayout } from "./AdminPageLayout";
import { DetailSection, EmptyNote, InfoRow, StatChip } from "./AdminDetailParts";
import { formatAdminDate } from "../lib/user-store";
import type { Lecturer, ManagedCourse } from "@/shared/types";

type Props = { lecturerId: string };

export function LecturerDetail({ lecturerId }: Props) {
  const { token } = useAuth();
  const [lecturer, setLecturer] = useState<Lecturer | null>(null);
  const [courses, setCourses] = useState<ManagedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Please log in again to view this lecturer.");
      return;
    }
    setLoading(true);
    setError("");
    Promise.all([fetchLecturer(token, lecturerId), fetchCourses(token, { lecturerId })])
      .then(([nextLecturer, nextCourses]) => {
        setLecturer(nextLecturer);
        setCourses(nextCourses);
      })
      .catch((err) => {
        setLecturer(null);
        setError(err instanceof Error ? err.message : "Failed to load lecturer details.");
      })
      .finally(() => setLoading(false));
  }, [token, lecturerId]);

  if (loading) {
    return (
      <AdminPageLayout backHref="/admin/lecturers" backLabel="Back to lecturers">
        <PageLoader label="Loading lecturer…" />
      </AdminPageLayout>
    );
  }

  if (error || !lecturer) {
    return (
      <AdminPageLayout backHref="/admin/lecturers" backLabel="Back to lecturers">
        <Card className="py-0">
          <CardContent className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-destructive">{error || "Lecturer not found."}</p>
            <Button className="mt-4" variant="outline" render={<Link href="/admin/lecturers" />}>
              Return to lecturers
            </Button>
          </CardContent>
        </Card>
      </AdminPageLayout>
    );
  }

  const subjects = lecturer.subjects ?? [];

  return (
    <AdminPageLayout
      backHref="/admin/lecturers"
      backLabel="Back to lecturers"
      actions={
        <Button variant="outline" render={<Link href={`/admin/lecturers/${lecturer.id}/edit`} />}>
          <Pencil />
          Edit lecturer
        </Button>
      }
    >
      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <CardContent className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-semibold text-primary-foreground">
              {lecturer.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lecturer.avatar} alt="" className="size-full object-cover" />
              ) : (
                lecturer.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight">{lecturer.name}</h1>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                <Mail className="size-3.5 shrink-0" />
                {lecturer.email || lecturer.title || lecturer.slug}
              </p>
              <div className="mt-2">
                <Badge
                  variant="outline"
                  className={
                    lecturer.status === "active"
                      ? "border-emerald-200 bg-emerald-50 font-normal text-emerald-700"
                      : "border-border bg-muted font-normal text-muted-foreground"
                  }
                >
                  {lecturer.status === "active" ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatChip value={courses.length} label="courses" />
            <StatChip value={subjects.length} label="subjects" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <DetailSection
          icon={<Mail className="size-4 text-muted-foreground" />}
          title="Profile"
          description="Contact and biography."
        >
          <CardContent className="px-5 py-1">
            <dl>
              <InfoRow label="Title" value={lecturer.title || "—"} />
              <InfoRow label="Email" value={lecturer.email || "—"} />
              <InfoRow label="Code" value={lecturer.code || "—"} />
              <InfoRow label="Slug" value={lecturer.slug} />
              <InfoRow label="Status" value={lecturer.status === "active" ? "Active" : "Inactive"} />
              <InfoRow label="Bio" value={lecturer.bio || "—"} />
              <InfoRow
                label="Joined"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-muted-foreground" />
                    {formatAdminDate(lecturer.createdAt)}
                  </span>
                }
              />
              <InfoRow label="Last updated" value={formatAdminDate(lecturer.updatedAt)} />
            </dl>
          </CardContent>
        </DetailSection>

        <div className="space-y-6">
          <DetailSection
            icon={<BookOpen className="size-4 text-muted-foreground" />}
            title="Courses"
            description="Courses this lecturer teaches."
          >
            {courses.length === 0 ? (
              <EmptyNote>No courses assigned yet.</EmptyNote>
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
                          {course.modulesCount ?? 0} modules · {course.lessonsCount ?? 0} lessons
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
            icon={<BookMarked className="size-4 text-muted-foreground" />}
            title="Subjects"
            description="Subjects this lecturer is linked to."
          >
            {subjects.length === 0 ? (
              <EmptyNote>No subjects linked yet.</EmptyNote>
            ) : (
              <ul className="divide-y">
                {subjects.map((subject) => (
                  <li key={subject.id}>
                    <Link
                      href={`/admin/subjects/${subject.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-muted/40"
                    >
                      <p className="font-medium leading-tight">{subject.name}</p>
                      <p className="text-xs text-muted-foreground">{subject.code || subject.slug}</p>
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
