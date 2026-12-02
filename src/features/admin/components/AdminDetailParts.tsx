import type { ReactNode } from "react";
import { Card, CardContent } from "@/features/admin/shadcn";

export function StatChip({ value, label }: { value: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/80 px-2.5 py-1.5 text-sm font-semibold">
      <span className="tabular-nums text-primary">{value}</span>
      {label}
    </span>
  );
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-3 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="max-w-[16rem] text-right text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

export function DetailSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-sm">
      <div className="border-b px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon}
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </Card>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <CardContent className="px-5 py-10 text-center text-sm text-muted-foreground">
      {children}
    </CardContent>
  );
}
