"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "@/features/auth";
import {
  Badge,
  Card,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/features/admin/shadcn";
import { AdminPageLayout } from "@/features/admin/components/AdminPageLayout";
import {
  AdminTablePagination,
  DEFAULT_ADMIN_PAGE_SIZE,
  paginateItems,
  type AdminPageSize,
} from "@/features/admin/components/AdminTablePagination";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import {
  fetchAdminPayments,
  type AdminPaymentRow,
  type AdminPaymentsReport,
} from "@/features/admin/api/reports-api";

function statusClass(status: string) {
  if (status === "paid") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "pending") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-border bg-muted text-muted-foreground";
}

function statusLabel(status: string) {
  if (status === "paid") return "Paid";
  if (status === "pending") return "Pending";
  if (status === "expired") return "Expired";
  return status;
}

function kindLabel(kind: string) {
  if (kind === "subscription") return "Subscription";
  if (kind === "certificate") return "Certificate";
  return kind;
}

function formatWhen(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminPaymentsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<AdminPaymentsReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<AdminPageSize>(DEFAULT_ADMIN_PAGE_SIZE);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void fetchAdminPayments(token)
      .then((report) => {
        if (!cancelled) setData(report);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load payments.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const payments = data?.payments ?? [];
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return payments;
    return payments.filter((payment) =>
      [payment.student, payment.course, payment.reference ?? "", payment.status, payment.kind]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [payments, search]);
  const paged = paginateItems(filtered, page, pageSize);

  return (
    <AdminPageLayout>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : (data?.summary.paid_count ?? 0)}</span>
          paid
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : `$${data?.summary.paid_amount ?? "0.00"}`}</span>
          paid total
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold text-foreground">
          <span className="tabular-nums text-primary">{loading ? "…" : (data?.summary.pending_count ?? 0)}</span>
          waiting
        </span>
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Payments</h2>
            <p className="text-sm text-muted-foreground">
              {loading ? "…" : `${filtered.length} payments`}
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search payments…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {error ? (
          <div className="border-b border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4">Student</TableHead>
              <TableHead className="px-4">Course</TableHead>
              <TableHead className="px-4">Type</TableHead>
              <TableHead className="px-4">Amount</TableHead>
              <TableHead className="px-4">Status</TableHead>
              <TableHead className="px-4">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="px-4 py-8">
                  <PageLoader compact label="Loading payments…" />
                </TableCell>
              </TableRow>
            ) : paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="px-4 py-16 text-center text-muted-foreground">
                  {search.trim() ? "No payments match your search." : "No payments yet."}
                </TableCell>
              </TableRow>
            ) : (
              paged.map((payment) => <PaymentRow key={payment.id} payment={payment} />)
            )}
          </TableBody>
        </Table>

        {!loading && !error ? (
          <AdminTablePagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        ) : null}
      </Card>
    </AdminPageLayout>
  );
}

function PaymentRow({ payment }: { payment: AdminPaymentRow }) {
  return (
    <TableRow>
      <TableCell className="px-4 py-2.5">
        <p className="font-medium leading-tight text-foreground">{payment.student}</p>
        <p className="text-sm leading-tight text-muted-foreground">{payment.reference || "—"}</p>
      </TableCell>
      <TableCell className="px-4 py-2.5 text-foreground">{payment.course}</TableCell>
      <TableCell className="px-4 py-2.5 text-foreground">{kindLabel(payment.kind)}</TableCell>
      <TableCell className="px-4 py-2.5 font-medium text-foreground">
        ${payment.amount}
      </TableCell>
      <TableCell className="px-4 py-2.5">
        <Badge variant="outline" className={statusClass(payment.status)}>
          {statusLabel(payment.status)}
        </Badge>
      </TableCell>
      <TableCell className="px-4 py-2.5 text-muted-foreground">
        {formatWhen(payment.paid_at ?? payment.created_at)}
      </TableCell>
    </TableRow>
  );
}
