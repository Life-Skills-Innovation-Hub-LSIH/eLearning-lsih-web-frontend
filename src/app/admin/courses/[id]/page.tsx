import { CourseDetail, RequireAdmin } from "@/features/admin";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminCourseDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <RequireAdmin>
      <CourseDetail courseId={id} />
    </RequireAdmin>
  );
}
