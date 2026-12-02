import { RequireAdmin, SubjectDetail } from "@/features/admin";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminSubjectDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <RequireAdmin>
      <SubjectDetail subjectId={id} />
    </RequireAdmin>
  );
}
