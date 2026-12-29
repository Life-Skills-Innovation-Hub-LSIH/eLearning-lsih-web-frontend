"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth";
import { AdminPageLayout } from "@/features/admin/components/AdminPageLayout";
import { AdminFormSection } from "@/features/admin/components/AdminFormFields";
import { fetchAdminSettings, updateAdminSettings } from "@/features/admin/api/settings-api";
import { Card, CardContent } from "@/features/admin/shadcn";
import { AvatarUploadField } from "@/shared/components/ui/AvatarUploadField";
import { ApiError } from "@/shared/api/client";
import { Settings, UserRound } from "lucide-react";

export default function AdminSettingsPage() {
  const { user, token, ready, refreshUser } = useAuth();
  const router = useRouter();
  const [price, setPrice] = useState("0.01");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ready && user?.role !== "admin") {
      router.replace("/admin");
    }
  }, [ready, user, router]);

  useEffect(() => {
    if (!token || user?.role !== "admin") return;
    void fetchAdminSettings(token)
      .then((settings) => setPrice(settings.monthly_price.toFixed(2)))
      .catch(() => undefined);
  }, [token, user?.role]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const settings = await updateAdminSettings(token, Number(price));
      setPrice(settings.monthly_price.toFixed(2));
      setMessage("Monthly price saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!ready || user?.role !== "admin" || !token) {
    return <p className="text-sm text-muted-foreground">Checking access…</p>;
  }

  return (
    <AdminPageLayout
      title="Settings"
      description="Manage platform configuration and administrator preferences."
    >
      <AdminFormSection icon={UserRound} title="Profile" description="Your account photo.">
        <AvatarUploadField
          token={token}
          name={user.name}
          firstName={user.firstName}
          avatarUrl={user.avatar}
          isSelf
          onChange={() => {}}
          onUploaded={() => {
            void refreshUser();
          }}
        />
      </AdminFormSection>

      <AdminFormSection
        icon={Settings}
        title="General"
        description="Basic site information and billing defaults."
      >
        <form onSubmit={onSave} className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center">
            <p className="text-sm font-medium">Site name</p>
            <p className="text-sm text-muted-foreground">Life Skills Innovation Hub</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center">
            <p className="text-sm font-medium">Currency</p>
            <p className="text-sm text-muted-foreground">USD</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center">
            <p className="text-sm font-medium">Student payment duration</p>
            <p className="text-sm text-muted-foreground">1 month, all paid courses</p>
          </div>
          <label className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center">
            <span className="text-sm font-medium">Monthly price</span>
            <input
              className="h-10 rounded-md border px-3 text-sm"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
            />
          </label>
          {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save monthly price"}
          </button>
        </form>
      </AdminFormSection>

      <Card className="border-dashed bg-muted/20 py-0 shadow-none">
        <CardContent className="px-5 py-4 text-sm text-muted-foreground">
          More platform settings will be added here as features are built.
        </CardContent>
      </Card>
    </AdminPageLayout>
  );
}
