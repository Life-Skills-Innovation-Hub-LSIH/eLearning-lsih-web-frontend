"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Mail, Pencil, Shield, UserRound } from "lucide-react";
import { useAuth } from "@/features/auth";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import { Button, Card, CardContent } from "@/features/admin/shadcn";
import { fetchUser } from "../api/users-api";
import { AdminPageLayout } from "./AdminPageLayout";
import { RoleBadge, StatusBadge } from "./RoleBadge";
import { StudentDetail } from "./StudentDetail";
import { DetailSection, EmptyNote, InfoRow, StatChip } from "./AdminDetailParts";
import { formatAdminDate, formatPaymentDuration, formatUserStatus, isStudentRole } from "../lib/user-store";
import type { ManagedUser, PaymentDuration } from "@/shared/types";

type Props = { userId: string };

export function UserDetail({ userId }: Props) {
  const { token } = useAuth();
  const [user, setUser] = useState<ManagedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Please log in again to view this user.");
      return;
    }
    setLoading(true);
    setError("");
    fetchUser(token, userId)
      .then(setUser)
      .catch((err) => {
        setUser(null);
        setError(err instanceof Error ? err.message : "Failed to load user details.");
      })
      .finally(() => setLoading(false));
  }, [token, userId]);

  if (loading) {
    return (
      <AdminPageLayout backHref="/admin/users" backLabel="Back to users">
        <PageLoader label="Loading user…" />
      </AdminPageLayout>
    );
  }

  if (error || !user) {
    return (
      <AdminPageLayout backHref="/admin/users" backLabel="Back to users">
        <Card className="py-0">
          <CardContent className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-destructive">{error || "User not found."}</p>
            <Button className="mt-4" variant="outline" render={<Link href="/admin/users" />}>
              Return to users
            </Button>
          </CardContent>
        </Card>
      </AdminPageLayout>
    );
  }

  if (isStudentRole(user.role)) {
    return (
      <StudentDetail
        studentId={user.id}
        backHref="/admin/users"
        backLabel="Back to users"
        editLabel="Edit user"
      />
    );
  }

  const name = `${user.firstName} ${user.lastName}`.trim() || user.username;

  return (
    <AdminPageLayout
      backHref="/admin/users"
      backLabel="Back to users"
      actions={
        <Button variant="outline" render={<Link href={`/admin/users/${user.id}/edit`} />}>
          <Pencil />
          Edit user
        </Button>
      }
    >
      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <CardContent className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <UserAvatar
              name={name}
              firstName={user.firstName}
              avatarUrl={user.avatar}
              title={name}
              size="xl"
            />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight">{name}</h1>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                <Mail className="size-3.5 shrink-0" />
                {user.email || "—"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <RoleBadge role={user.role} />
                <StatusBadge status={user.status} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatChip value={formatRoleLabelSafe(user.role)} label="role" />
            <StatChip value={formatUserStatus(user.status)} label="status" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <DetailSection
          icon={<UserRound className="size-4 text-muted-foreground" />}
          title="Profile"
          description="Account details for this user."
        >
          <CardContent className="px-5 py-1">
            <dl>
              <InfoRow label="Username" value={user.username || "—"} />
              <InfoRow label="Email" value={user.email || "—"} />
              <InfoRow label="Role" value={formatRoleLabelSafe(user.role)} />
              <InfoRow label="Payment status" value={formatUserStatus(user.status)} />
              <InfoRow
                label="Subscription"
                value={
                  user.paymentDuration
                    ? formatPaymentDuration(user.paymentDuration as PaymentDuration)
                    : "Not started"
                }
              />
              <InfoRow
                label="Joined"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-muted-foreground" />
                    {formatAdminDate(user.createdAt)}
                  </span>
                }
              />
            </dl>
          </CardContent>
        </DetailSection>

        <DetailSection
          icon={<Shield className="size-4 text-muted-foreground" />}
          title="Access"
          description="What this account can open."
        >
          <EmptyNote>
            This admin account manages the portal. Course progress stays on each student profile.
          </EmptyNote>
        </DetailSection>
      </div>
    </AdminPageLayout>
  );
}

function formatRoleLabelSafe(role: ManagedUser["role"]) {
  return role === "admin" ? "Admin" : "Student";
}
