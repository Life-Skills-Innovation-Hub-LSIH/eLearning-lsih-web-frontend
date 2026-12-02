"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Banknote, CalendarClock, CircleCheck, CircleX, CreditCard, Search } from "lucide-react";
import { useAuth } from "@/features/auth";
import {
  Badge,
  Card,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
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

function statusClass(status: AdminPaymentRow["status"]) {
  if (status === "paid") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "expire") return "border-border bg-muted text-muted-foreground";
  return "border-red-200 bg-red-50 text-red-700";
}

function statusLabel(status: AdminPaymentRow["status"]) {
  if (status === "paid") return "Paid";
  if (status === "expire") return "Expired";
  return "False";
}

function durationLabel(days: number | null) {
  if (days == null) return "—";
  if (days === 1) return "1 day";
  return `${days} days`;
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

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function inPeriod(payment: AdminPaymentRow, year: string, month: string, from: string, to: string) {
  if (!payment.occurred_at) return year === "all" && month === "all" && !from && !to;
  const date = new Date(payment.occurred_at);
  if (Number.isNaN(date.getTime())) return false;
  if (from || to) {
    if (from && date < new Date(`${from}T00:00:00`)) return false;
    if (to && date > new Date(`${to}T23:59:59`)) return false;
    return true;
  }
  if (year !== "all" && date.getFullYear() !== Number(year)) return false;
  if (month !== "all" && date.getMonth() !== Number(month)) return false;
  return true;
}

export default function AdminPaymentsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<AdminPaymentsReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("all");
  const [month, setMonth] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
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
  const years = useMemo(() => {
    const found = new Set<number>();
    for (const payment of payments) {
      if (!payment.occurred_at) continue;
      const date = new Date(payment.occurred_at);
      if (!Number.isNaN(date.getTime())) found.add(date.getFullYear());
    }
    return [...found].sort((a, b) => b - a);
  }, [payments]);
  const dated = useMemo(
    () => payments.filter((payment) => inPeriod(payment, year, month, from, to)),
    [payments, year, month, from, to],
  );
  const stats = useMemo(
    () => ({
      total: dated.length,
      paid: dated.filter((payment) => payment.status === "paid").length,
      expire: dated.filter((payment) => payment.status === "expire").length,
      false: dated.filter((payment) => payment.status === "false").length,
      amount: dated.reduce((sum, payment) => {
        if (payment.status === "false") return sum;
        return sum + Number(payment.amount || 0);
      }, 0),
    }),
    [dated],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return dated;
    return dated.filter((payment) => payment.student.toLowerCase().includes(query));
  }, [dated, search]);
  const paged = paginateItems(filtered, page, pageSize);
  const cards = [
    { label: "Total payments", value: stats.total, icon: CreditCard },
    { label: "Total amount", value: `$${stats.amount.toFixed(2)}`, icon: Banknote },
    { label: "Paid", value: stats.paid, icon: CircleCheck },
    { label: "Expired", value: stats.expire, icon: CalendarClock },
    { label: "False", value: stats.false, icon: CircleX },
  ];

  return (
    <AdminPageLayout>
      <div className="flex flex-wrap items-end gap-3">
        <FilterField label="Year">
          <Select
            value={year}
            onValueChange={(value) => {
              if (!value) return;
              setYear(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-36 cursor-pointer bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {years.map((item) => (
                <SelectItem key={item} value={String(item)}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField label="Month">
          <Select
            value={month}
            onValueChange={(value) => {
              if (!value) return;
              setMonth(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-40 cursor-pointer bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All months</SelectItem>
              {MONTHS.map((name, index) => (
                <SelectItem key={name} value={String(index)}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        <FilterField label="From">
          <input
            type="date"
            className="h-9 cursor-pointer rounded-lg border border-input bg-white px-3 text-sm text-foreground [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </FilterField>
        <FilterField label="To">
          <input
            type="date"
            className="h-9 cursor-pointer rounded-lg border border-input bg-white px-3 text-sm text-foreground [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </FilterField>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-[var(--admin-border)] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--admin-muted)]">{item.label}</p>
                  <p className="mt-2 text-xl font-semibold text-[var(--admin-text)]">
                    {loading ? "…" : item.value}
                  </p>
                </div>
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[var(--admin-brand-soft)] text-[var(--admin-brand)]">
                  <Icon className="size-4" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search student name"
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
              <TableHead className="px-4">Duration</TableHead>
              <TableHead className="px-4">Full price</TableHead>
              <TableHead className="px-4">Discount</TableHead>
              <TableHead className="px-4">Promo code</TableHead>
              <TableHead className="px-4">Status</TableHead>
              <TableHead className="px-4">Date time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="px-4 py-8">
                  <PageLoader compact label="Loading payments…" />
                </TableCell>
              </TableRow>
            ) : paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="px-4 py-16 text-center text-muted-foreground">
                  {search.trim()
                    ? "No student matches that name."
                    : from || to || year !== "all" || month !== "all"
                      ? "No payments in this period."
                      : "No payments yet."}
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

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-[var(--admin-muted)]">
      {label}
      {children}
    </label>
  );
}

function PaymentRow({ payment }: { payment: AdminPaymentRow }) {
  return (
    <TableRow>
      <TableCell className="px-4 py-2.5">
        <p className="font-medium leading-tight text-foreground">{payment.student}</p>
        <p className="text-sm leading-tight text-muted-foreground">{payment.course}</p>
      </TableCell>
      <TableCell className="px-4 py-2.5 font-medium text-foreground">
        {durationLabel(payment.days_left)}
      </TableCell>
      <TableCell className="px-4 py-2.5 font-medium text-foreground">
        ${payment.full_price}
      </TableCell>
      <TableCell className="px-4 py-2.5 text-foreground">
        {payment.discount_percent == null ? "0%" : `${payment.discount_percent}%`}
      </TableCell>
      <TableCell className="px-4 py-2.5 text-foreground">
        {payment.promo_code || "N/A"}
      </TableCell>
      <TableCell className="px-4 py-2.5">
        <Badge variant="outline" className={statusClass(payment.status)}>
          {statusLabel(payment.status)}
        </Badge>
      </TableCell>
      <TableCell className="px-4 py-2.5 text-muted-foreground">
        {formatWhen(payment.occurred_at)}
      </TableCell>
    </TableRow>
  );
}
