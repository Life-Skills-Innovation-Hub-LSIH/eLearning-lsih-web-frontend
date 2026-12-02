import { RequireAdmin, UserDetail } from "@/features/admin";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminUserDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <RequireAdmin>
      <UserDetail userId={id} />
    </RequireAdmin>
  );
}
