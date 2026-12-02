import { LecturerDetail, RequireAdmin } from "@/features/admin";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminLecturerDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <RequireAdmin>
      <LecturerDetail lecturerId={id} />
    </RequireAdmin>
  );
}
