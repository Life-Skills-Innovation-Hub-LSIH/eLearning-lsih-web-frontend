"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock,
  FileText,
  Home,
  Lock,
  SquarePlay,
  Star,
} from "lucide-react";
import { EnrollButton } from "./EnrollButton";
import { CourseReviewsSection } from "./CourseReviewsSection";
import { resolveMediaUrl } from "@/shared/lib/media";
import { useLocale } from "@/shared/i18n/locale-context";
import type { CatalogCourse, CatalogModule } from "@/features/learning/api/enrollment-api";

type Tab = "about" | "courses" | "reviews";

const PARTNERS = [
  { src: "/assets/partners/logoMOEYS.png", alt: "Ministry of Education" },
  { src: "/assets/partners/logoRUPP.png", alt: "Royal University of Phnom Penh" },
  { src: "/assets/partners/logoUME.png", alt: "University of Management and Economics" },
  { src: "/assets/partners/logoTechMentor.png", alt: "Tech Mentor" },
  { src: "/assets/partners/logoLSIH.png", alt: "Life Skills Innovation Hub" },
];

function formatDuration(
  minutes: number | null | undefined,
  t: (key: "course.durationHours" | "course.durationMinutes") => string,
) {
  if (!minutes || minutes <= 0) return null;
  if (minutes < 60) return t("course.durationMinutes").replace("{n}", String(minutes));
  const hours = Math.round((minutes / 60) * 10) / 10;
  return t("course.durationHours").replace("{n}", String(hours));
}

function moduleMinutes(module: CatalogModule) {
  return (module.lessons ?? []).reduce((sum, lesson) => sum + (lesson.duration_minutes ?? 0), 0);
}

function moduleIncludes(module: CatalogModule) {
  const lessons = module.lessons ?? [];
  return {
    videos: lessons.filter((lesson) => lesson.content_type === "video").length,
    readings: lessons.filter(
      (lesson) => lesson.content_type === "text" || lesson.content_type === "file",
    ).length,
    assignments: (module.quizzes ?? []).length,
  };
}

function learningPoints(course: CatalogCourse, locale: "km" | "en") {
  const fromText = [course.short_description, course.description]
    .filter(Boolean)
    .join("\n")
    .split(/\n+|(?<=\.)\s+/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter((line) => line.length > 24 && line.length < 220);

  const extras =
    locale === "km"
      ? [
          "រៀនតាមម៉ូឌុល មេរៀន និងសំណួរសាកល្បង។",
          "ទទួលវិញ្ញាបនបត្រអេឡិចត្រូនិកពេលបញ្ចប់វគ្គ។",
        ]
      : [
          "Follow the modules, lessons, and quizzes in order.",
          "Earn a certificate when you finish the course.",
        ];

  return Array.from(new Set([...fromText, ...extras])).slice(0, 6);
}

function toolPills(modules: CatalogModule[], locale: "km" | "en") {
  const types = new Set((modules.flatMap((module) => module.lessons ?? [])).map((l) => l.content_type));
  const labels: string[] = [];
  if (types.has("video")) labels.push(locale === "km" ? "វីដេអូមេរៀន" : "Video lessons");
  if (types.has("file")) labels.push(locale === "km" ? "ឯកសារ PDF" : "PDF materials");
  if (types.has("text")) labels.push(locale === "km" ? "មេរៀនអត្ថបទ" : "Reading lessons");
  if (modules.some((module) => (module.quizzes ?? []).length > 0)) {
    labels.push(locale === "km" ? "សំណួរសាកល្បង" : "Quizzes");
  }
  labels.push(locale === "km" ? "វិញ្ញាបនបត្រ" : "Certificate");
  return labels;
}

function levelCopy(level: string | null | undefined, locale: "km" | "en") {
  if (level === "beginner") return locale === "km" ? "ថ្នាក់ដំបូង" : "Beginner level";
  if (level === "intermediate") return locale === "km" ? "ថ្នាក់មធ្យម" : "Intermediate level";
  if (level === "advanced") return locale === "km" ? "ថ្នាក់ខ្ពស់" : "Advanced level";
  return locale === "km" ? "គ្រប់កម្រិត" : "All levels";
}

const SECTION_IDS: Tab[] = ["about", "courses", "reviews"];

export function CourseCatalogDetail({ course }: { course: CatalogCourse }) {
  const { t, locale } = useLocale();
  const [tab, setTab] = useState<Tab>("about");
  const [openModules, setOpenModules] = useState<Set<string>>(() => {
    const first = course.modules?.[0];
    return new Set(first ? [String(first.id)] : []);
  });
  const [compactNav, setCompactNav] = useState(false);
  const [pendingSection, setPendingSection] = useState<Tab | null>(null);

  const modules = course.modules ?? [];
  const lessonCount = modules.reduce((sum, module) => sum + (module.lessons?.length ?? 0), 0);
  const subjects = course.subjects ?? [];
  const cover = resolveMediaUrl(course.cover_image);
  const lecturerAvatar = resolveMediaUrl(course.lecturer?.avatar);
  const totalMinutes =
    course.duration_minutes && course.duration_minutes > 0
      ? course.duration_minutes
      : modules.reduce((sum, module) => sum + moduleMinutes(module), 0);
  const durationLabel = formatDuration(totalMinutes, t);
  const outcomes = useMemo(() => learningPoints(course, locale), [course, locale]);
  const tools = useMemo(() => toolPills(modules, locale), [modules, locale]);
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "about", label: t("course.tabAbout") },
    { id: "courses", label: t("course.tabCourses") },
    { id: "reviews", label: t("course.tabReviews") },
  ];

  useEffect(() => {
    const hero = document.getElementById("course-hero");
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => setCompactNav(!entry.isIntersecting),
      { threshold: 0.12, rootMargin: "-72px 0px 0px 0px" },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const ratios = new Map<Tab, number>();
    const observers = SECTION_IDS.map((id) => {
      const el = document.getElementById(`course-${id}`);
      if (!el) return null;
      const observer = new IntersectionObserver(
        ([entry]) => {
          ratios.set(id, entry.intersectionRatio);
          let next: Tab = "about";
          let best = 0;
          ratios.forEach((ratio, key) => {
            if (ratio > best) {
              best = ratio;
              next = key;
            }
          });
          if (best > 0) setTab(next);
        },
        { rootMargin: "-28% 0px -58% 0px", threshold: [0, 0.12, 0.25, 0.4, 0.6, 0.85] },
      );
      observer.observe(el);
      return observer;
    });
    return () => observers.forEach((observer) => observer?.disconnect());
  }, []);

  function navOffset() {
    const headerH = document.querySelector("header")?.getBoundingClientRect().height ?? 64;
    const navH = document.querySelector("[data-course-nav]")?.getBoundingClientRect().height ?? 120;
    return headerH + navH + 24;
  }

  function goTo(id: Tab) {
    setTab(id);
    setCompactNav(true);
    setPendingSection(id);
  }

  useEffect(() => {
    if (!pendingSection) return;
    const el = document.getElementById(`course-${pendingSection}`);
    setPendingSection(null);
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top - navOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [pendingSection]);

  return (
    <main className="bg-white">
      <section
        id="course-hero"
        className="relative isolate flex min-h-[34rem] flex-col overflow-hidden bg-[#eef4fa] lg:min-h-[38rem]"
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-white" />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[50%] lg:block" aria-hidden>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt=""
              className="h-full w-full object-cover object-[86%_center] opacity-55 [mask-image:linear-gradient(to_right,transparent,black_38%,black)]"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_70%_40%,#b9d4f4_0%,transparent_58%),radial-gradient(ellipse_at_90%_80%,#9ec0ea_0%,transparent_50%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#eef4fa] via-[#eef4fa]/55 to-transparent" />
        </div>

        <nav
          aria-label="Breadcrumb"
          className="container-page relative z-20 flex items-center gap-2 overflow-x-auto whitespace-nowrap pt-6 pb-2 text-[0.8125rem] text-[#5b6b7c]"
        >
          <Link href="/" className="inline-flex shrink-0 items-center transition hover:text-[var(--brand)]" aria-label="Home">
            <Home className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9aa8b6]" />
          <Link href="/courses" className="shrink-0 transition hover:text-[var(--brand)] hover:underline">
            {t("course.courses")}
          </Link>
          {subjects[0] ? (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9aa8b6]" />
              <Link
                href={`/courses?subject_id=${encodeURIComponent(String(subjects[0].id))}`}
                className="shrink-0 transition hover:text-[var(--brand)] hover:underline"
              >
                {subjects[0].name}
              </Link>
            </>
          ) : null}
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9aa8b6]" />
          <span className="shrink-0 text-[#3d4a5c]">{course.title}</span>
        </nav>

        <div className="container-page relative z-10 flex flex-1 items-center pb-14">
          <div className="max-w-xl space-y-5 lg:max-w-[34rem]">
            <h1 className="font-display text-[2.5rem] font-bold leading-[1.08] tracking-tight text-[var(--ink)] sm:text-[3.15rem]">
              {course.title}
            </h1>
            <div className="space-y-2 text-[0.98rem] leading-relaxed text-[#1f2a37]">
              <p>{course.short_description || course.description || t("course.noDescription")}</p>
              {course.description && course.short_description ? <p>{course.description}</p> : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm text-[#1f2a37]">
              <div className="flex flex-wrap items-center gap-2">
                {lecturerAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lecturerAvatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-semibold text-white">
                    {(course.lecturer?.name ?? "L").slice(0, 1)}
                  </span>
                )}
                <span>
                  {t("course.instructors")}{" "}
                  <span className="font-semibold underline decoration-[var(--ink)]/50 underline-offset-2">
                    {course.lecturer?.name ?? t("course.instructorTba")}
                  </span>
                </span>
              </div>
              {durationLabel ? (
                <span className="inline-flex items-center gap-1.5 text-[#1f2a37]">
                  <Clock className="h-4 w-4 text-[var(--brand)]" strokeWidth={2} />
                  {t("course.approxDuration").replace("{n}", durationLabel)}
                </span>
              ) : null}
            </div>

            <div className="pt-2">
              <EnrollButton
                courseId={String(course.id)}
                slug={course.slug}
                title={course.title}
                price={course.price ?? 0}
                variant="hero"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container-page relative z-20 -mt-14">
        <div className="grid overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_2px_4px_rgba(15,23,42,0.04),0_12px_32px_rgba(15,23,42,0.06)] sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_0.7fr_0.7fr_0.9fr]">
          <StatCell
            variant="featured"
            icon={
              <span className="flex items-center text-[#e2b13c]">
                <Award className="h-11 w-11 fill-[#f3d27a] text-[#e2b13c]" strokeWidth={1.4} />
                <Award className="h-11 w-11 -ml-2.5 fill-[#f3d27a] text-[#e2b13c]" strokeWidth={1.4} />
              </span>
            }
            title={t("course.moduleSeries").replace("{n}", String(modules.length))}
            hint={t("course.moduleSeriesHint")}
          />
          <StatCell variant="metric" title={durationLabel ?? "—"} hint={t("course.totalTime")} />
          <StatCell
            variant="metric"
            title={(course.enrollments_count ?? 0).toLocaleString()}
            hint={t("course.statEnrolled")}
          />
          <StatCell
            variant="metric"
            title={
              <span className="inline-flex items-center gap-1.5">
                {course.rating != null ? course.rating.toFixed(1) : "—"}
                <Star className="h-5 w-5 fill-[#1a1f2e] text-[#1a1f2e]" />
              </span>
            }
            hint={
              course.reviews_count
                ? t("course.statReviews").replace("{n}", String(course.reviews_count))
                : t("reviews.noRatings")
            }
          />
          <StatCell
            variant="label"
            title={
              <span className="inline-flex items-center gap-1.5">
                {levelCopy(course.level, locale)}
                <CircleHelp className="h-4 w-4 text-[#8b97a6]" strokeWidth={2} />
              </span>
            }
            hint={t("course.levelHint")}
            last
          />
        </div>
      </div>

      <div data-course-nav className="sticky top-16 z-30 mt-10 border-b border-[var(--line)] bg-white/95 backdrop-blur-sm">
        {compactNav ? (
          <div className="container-page flex items-center justify-between gap-4 py-3">
            <p className="truncate text-sm font-semibold text-[var(--ink)] sm:text-base">{course.title}</p>
            <EnrollButton
              courseId={String(course.id)}
              slug={course.slug}
              title={course.title}
              price={course.price ?? 0}
              variant="bar"
            />
          </div>
        ) : null}
        <div className="container-page flex gap-1 overflow-x-auto">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(item.id)}
              className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors duration-200 ${
                tab === item.id
                  ? "border-[var(--brand)] text-[var(--brand)]"
                  : "border-transparent text-[#5b6b7c] hover:text-[var(--ink)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-page space-y-14 py-10 sm:py-12">
        <section id="course-about" className="scroll-mt-[12rem]">
          <AboutPanel
            outcomes={outcomes}
            skills={subjects.map((s) => s.name)}
            tools={tools}
            modules={modules.length}
            durationLabel={durationLabel}
            levelLabel={levelCopy(course.level, locale)}
            t={t}
          />
        </section>

        <section id="course-courses" className="scroll-mt-[12rem]">
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <h2 className="text-[1.35rem] font-semibold tracking-tight text-[var(--ink)]">
                {t("course.curriculum")}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                {t("course.thereAreModules").replace("{n}", String(modules.length))}
                {lessonCount > 0
                  ? ` · ${t("course.lessonsCount").replace("{n}", String(lessonCount))}`
                  : ""}
              </p>

              {modules.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-[var(--line)] p-6 text-[var(--muted)]">
                  {t("course.noModules")}
                </p>
              ) : (
                <div className="mt-6 space-y-3">
                  {modules.map((module, index) => {
                    const key = String(module.id);
                    const open = openModules.has(key);
                    const minutes = moduleMinutes(module);
                    const duration = formatDuration(minutes, t);
                    const includes = moduleIncludes(module);
                    const moduleLessonCount = module.lessons?.length ?? 0;
                    const included: Array<{ icon: typeof SquarePlay; label: string }> = [];
                    if (includes.videos > 0) {
                      included.push({
                        icon: SquarePlay,
                        label: t(includes.videos === 1 ? "course.videoCount" : "course.videosCount").replace(
                          "{n}",
                          String(includes.videos),
                        ),
                      });
                    }
                    if (includes.readings > 0) {
                      included.push({
                        icon: FileText,
                        label: t(includes.readings === 1 ? "course.readingCount" : "course.readingsCount").replace(
                          "{n}",
                          String(includes.readings),
                        ),
                      });
                    }
                    if (includes.assignments > 0) {
                      included.push({
                        icon: ClipboardList,
                        label: t(
                          includes.assignments === 1 ? "course.assignmentCount" : "course.assignmentsCount",
                        ).replace("{n}", String(includes.assignments)),
                      });
                    }
                    return (
                      <article
                        key={key}
                        className={`overflow-hidden rounded-2xl border bg-white transition ${
                          open
                            ? "border-[color-mix(in_srgb,var(--brand)_28%,white)] shadow-[0_8px_24px_rgba(15,23,42,0.05)]"
                            : "border-[#e6e8ec] hover:border-[#d5dbe3]"
                        }`}
                      >
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 px-4 py-4 text-left sm:gap-4 sm:px-5"
                          aria-expanded={open}
                          onClick={() =>
                            setOpenModules((current) => {
                              const next = new Set(current);
                              if (next.has(key)) next.delete(key);
                              else next.add(key);
                              return next;
                            })
                          }
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                              open
                                ? "bg-[var(--brand)] text-white"
                                : "bg-[var(--brand-soft)] text-[var(--brand)]"
                            }`}
                          >
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[1.02rem] font-semibold text-[var(--ink)]">
                              {module.title}
                            </span>
                            <span className="mt-0.5 block text-sm text-[var(--muted)]">
                              {t("course.moduleLabel").replace("{n}", String(index + 1))}
                              {moduleLessonCount
                                ? ` · ${t("course.lessonsCount").replace("{n}", String(moduleLessonCount))}`
                                : ""}
                              {duration ? ` · ${duration}` : ""}
                            </span>
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 shrink-0 text-[#7b8794] transition ${open ? "rotate-180 text-[var(--brand)]" : ""}`}
                          />
                        </button>
                        {open ? (
                          <div className="border-t border-[#eef1f5] px-4 pb-5 pt-4 sm:px-5">
                            {module.description ? (
                              <p className="text-sm leading-relaxed text-[#3d4a5c]">{module.description}</p>
                            ) : null}
                            {included.length > 0 ? (
                              <ul className={`flex flex-wrap gap-2 ${module.description ? "mt-4" : ""}`}>
                                {included.map((item) => (
                                  <li
                                    key={item.label}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f7fb] px-3 py-1 text-xs font-medium text-[#3d4a5c]"
                                  >
                                    <item.icon className="h-3.5 w-3.5 text-[var(--brand)]" strokeWidth={1.9} />
                                    {item.label}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                            <ModuleDetails module={module} price={course.price ?? 0} t={t} />
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="h-fit rounded-2xl border border-[#e6e8ec] bg-[#f8fafc] p-5 lg:sticky lg:top-44">
              <h3 className="text-base font-semibold text-[#1b1f24]">
                {locale === "km" ? "គ្រូបង្រៀន" : "Instructor"}
              </h3>
              {course.rating != null ? (
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-[#5f6368]">
                  <span>{t("course.instructorRatings")}</span>
                  <span className="font-semibold text-[#1b1f24]">{course.rating.toFixed(1)}</span>
                  <Star className="h-4 w-4 fill-[#1b1f24] text-[#1b1f24]" />
                  {course.reviews_count ? (
                    <span>({course.reviews_count.toLocaleString()})</span>
                  ) : null}
                </p>
              ) : null}
              <div className="mt-4 flex items-start gap-3">
                {lecturerAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lecturerAvatar} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1b1f24] text-sm font-semibold text-white">
                    {(course.lecturer?.name ?? "L").slice(0, 1)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--brand)]">
                    {course.lecturer?.name ?? t("course.instructorTba")}
                  </p>
                  {course.lecturer?.title ? (
                    <p className="text-sm text-[#5f6368]">{course.lecturer.title}</p>
                  ) : null}
                  <p className="mt-1 text-sm text-[#5f6368]">
                    {t("course.learningModules").replace("{n}", String(modules.length))}
                    {course.enrollments_count
                      ? ` · ${t("course.learnersCount").replace("{n}", course.enrollments_count.toLocaleString())}`
                      : lessonCount
                        ? ` · ${t("course.lessonsCount").replace("{n}", String(lessonCount))}`
                        : ""}
                  </p>
                </div>
              </div>
              <div className="mt-5 border-t border-[#e6e8ec] pt-5">
                <h3 className="text-base font-semibold text-[#1b1f24]">{t("course.offeredBy")}</h3>
                <div className="mt-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/partners/logoLSIH.png" alt="" className="h-10 w-10 object-contain" />
                  <p className="text-sm font-semibold text-[var(--brand)]">Life Skills Innovation Hub</p>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section id="course-reviews" className="scroll-mt-[12rem]">
          <CourseReviewsSection
            embedded
            courseSlug={course.slug}
            courseId={course.id}
            rating={course.rating}
            reviewsCount={course.reviews_count}
          />
        </section>
      </div>
    </main>
  );
}

function ModuleDetails({
  module,
  price,
  t,
}: {
  module: CatalogModule;
  price: number;
  t: ReturnType<typeof useLocale>["t"];
}) {
  const lessons = module.lessons ?? [];
  const quizzes = module.quizzes ?? [];
  const openLessons = lessons.filter((lesson) => !lesson.locked);
  const lockedLessons = lessons.filter((lesson) => lesson.locked);
  const openQuizzes = quizzes.filter((quiz) => !quiz.locked);
  const lockedQuizzes = quizzes.filter((quiz) => quiz.locked);

  function LessonIcon({
    type,
    locked,
  }: {
    type?: "video" | "text" | "file" | "quiz";
    locked?: boolean;
  }) {
    if (locked) return <Lock className="h-4 w-4" strokeWidth={2} />;
    if (type === "video") return <SquarePlay className="h-4 w-4" strokeWidth={1.9} />;
    if (type === "file") return <FileText className="h-4 w-4" strokeWidth={1.9} />;
    if (type === "quiz") return <ClipboardList className="h-4 w-4" strokeWidth={1.9} />;
    return <BookOpen className="h-4 w-4" strokeWidth={1.9} />;
  }

  return (
    <div className="mt-4 space-y-2">
      {openLessons.length > 0 || openQuizzes.length > 0 ? (
        <ul className="space-y-1.5">
          {openLessons.map((lesson) => (
            <li
              key={String(lesson.id)}
              className="flex items-center gap-3 rounded-xl bg-[#f7f9fc] px-3 py-2.5 text-sm text-[var(--ink)]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--brand)] shadow-[0_0_0_1px_rgba(15,23,42,0.05)]">
                <LessonIcon type={lesson.content_type} />
              </span>
              <span className="min-w-0 flex-1 leading-snug">{lesson.title}</span>
              {lesson.duration_minutes ? (
                <span className="shrink-0 text-xs text-[var(--muted)]">
                  {t("course.durationMinutes").replace("{n}", String(lesson.duration_minutes))}
                </span>
              ) : null}
            </li>
          ))}
          {openQuizzes.map((quiz) => (
            <li
              key={String(quiz.id)}
              className="flex items-center gap-3 rounded-xl bg-[#f7f9fc] px-3 py-2.5 text-sm text-[var(--ink)]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--brand)] shadow-[0_0_0_1px_rgba(15,23,42,0.05)]">
                <LessonIcon type="quiz" />
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                {t("course.quizLabel").replace("{title}", quiz.title)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {price > 0 && (lockedLessons.length > 0 || lockedQuizzes.length > 0) ? (
        <div className="pt-2">
          <h3 className="mb-2 text-sm font-semibold text-[var(--ink)]">
            {t("course.unlockPaid").replace("{price}", `$${price.toFixed(2)}`)}
          </h3>
          <ul className="space-y-1.5">
            {lockedLessons.map((lesson) => (
              <li
                key={String(lesson.id)}
                className="flex items-center gap-3 rounded-xl bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#6b7785]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#8b97a6] shadow-[0_0_0_1px_rgba(15,23,42,0.05)]">
                  <LessonIcon type={lesson.content_type} locked />
                </span>
                <span className="min-w-0 flex-1 leading-snug">{lesson.title}</span>
              </li>
            ))}
            {lockedQuizzes.map((quiz) => (
              <li
                key={String(quiz.id)}
                className="flex items-center gap-3 rounded-xl bg-[#f7f9fc] px-3 py-2.5 text-sm text-[#6b7785]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#8b97a6] shadow-[0_0_0_1px_rgba(15,23,42,0.05)]">
                  <LessonIcon type="quiz" locked />
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  {t("course.quizLabel").replace("{title}", quiz.title)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function StatCell({
  icon,
  title,
  hint,
  last,
  variant = "metric",
}: {
  icon?: ReactNode;
  title: ReactNode;
  hint: string;
  last?: boolean;
  variant?: "featured" | "metric" | "label";
}) {
  const titleClass =
    variant === "metric"
      ? "text-[1.65rem] font-bold leading-none tracking-tight text-[var(--ink)]"
      : "text-[1.05rem] font-bold leading-snug text-[var(--ink)]";

  if (variant === "featured") {
    return (
      <div className={`flex items-center gap-4 px-7 py-6 ${last ? "" : "lg:border-r lg:border-[#eceff3]"}`}>
        {icon ? <div className="shrink-0">{icon}</div> : null}
        <div className="min-w-0">
          <div className={titleClass}>{title}</div>
        </div>
        <p className="hidden min-w-0 flex-1 text-sm leading-snug text-[#6b7785] sm:block">{hint}</p>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 px-5 py-7 ${last ? "" : "lg:border-r lg:border-[#eceff3]"}`}>
      {icon ? <div className="shrink-0">{icon}</div> : null}
      <div className="min-w-0">
        <div className={titleClass}>{title}</div>
        <p className="mt-1.5 text-sm leading-snug text-[#6b7785]">{hint}</p>
      </div>
    </div>
  );
}

function AboutPanel({
  outcomes,
  skills,
  tools,
  modules,
  durationLabel,
  levelLabel,
  t,
}: {
  outcomes: string[];
  skills: string[];
  tools: string[];
  modules: number;
  durationLabel: string | null;
  levelLabel: string;
  t: ReturnType<typeof useLocale>["t"];
}) {
  const [showAllSkills, setShowAllSkills] = useState(false);
  const visibleSkills = showAllSkills ? skills : skills.slice(0, 8);

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h2 className="mb-5 text-xl font-semibold text-[var(--ink)]">{t("course.whatYouLearn")}</h2>
        <ul className="grid gap-x-12 gap-y-4 sm:grid-cols-2">
          {outcomes.map((item) => (
            <li key={item} className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-[var(--ink)]">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" strokeWidth={2.4} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {skills.length > 0 ? (
        <div>
          <h2 className="mb-4 text-xl font-semibold text-[var(--ink)]">{t("course.skillsGain")}</h2>
          <div className="flex flex-wrap gap-2">
            {visibleSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-[#eef1f6] px-3.5 py-1.5 text-sm text-[#3d4a5c]"
              >
                {skill}
              </span>
            ))}
            {skills.length > 8 ? (
              <button
                type="button"
                className="text-sm font-semibold text-[var(--brand)]"
                onClick={() => setShowAllSkills((v) => !v)}
              >
                {showAllSkills ? "—" : t("course.showAll")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div>
        <h2 className="mb-4 text-xl font-semibold text-[var(--ink)]">{t("course.toolsLearn")}</h2>
        <div className="flex flex-wrap gap-2">
          {tools.map((tool) => (
            <span key={tool} className="rounded-full bg-[#eef1f6] px-3.5 py-1.5 text-sm text-[#3d4a5c]">
              {tool}
            </span>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-5 text-xl font-semibold text-[var(--ink)]">{t("course.detailsKnow")}</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <DetailItem
            icon={<BookOpen className="h-6 w-6" />}
            title={t("course.moduleSeries").replace("{n}", String(modules))}
            hint={t("course.moduleSeriesHint")}
          />
          <DetailItem
            icon={<BadgeCheck className="h-6 w-6" />}
            title={t("course.shareableCert")}
            hint={t("course.shareableCertHint")}
          />
          <DetailItem
            icon={<Award className="h-6 w-6" />}
            title={levelLabel}
            hint={t("course.levelHint")}
          />
          <DetailItem
            icon={<Clock className="h-6 w-6" />}
            title={durationLabel ? t("course.approxDuration").replace("{n}", durationLabel) : t("course.flexible")}
            hint={t("course.flexibleHint")}
          />
        </div>
      </div>

      <div className="flex flex-col gap-6 rounded-xl border border-[var(--line)] px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="max-w-md text-xl font-semibold leading-snug text-[var(--ink)]">
          {t("course.partnersTitle")}
        </h3>
        <div className="flex flex-wrap items-center gap-6">
          {PARTNERS.map((partner) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={partner.src}
              src={partner.src}
              alt={partner.alt}
              className="h-9 w-auto object-contain opacity-80"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DetailItem({
  icon,
  title,
  hint,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex gap-3">
      <span className="text-[var(--brand)]">{icon}</span>
      <div>
        <p className="font-semibold text-[var(--ink)]">{title}</p>
        <p className="mt-0.5 text-sm text-[var(--muted)]">{hint}</p>
      </div>
    </div>
  );
}
