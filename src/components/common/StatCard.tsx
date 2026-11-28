import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: ReactNode;
  unit?: string;
  icon: LucideIcon;
  tone?: "primary" | "water" | "sun" | "soil" | "muted" | "destructive";
  hint?: ReactNode;
  badge?: ReactNode;
  loading?: boolean;
  className?: string;
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  primary: "bg-primary/10 text-primary",
  water: "bg-water/10 text-water",
  sun: "bg-sun/10 text-sun",
  soil: "bg-soil/10 text-soil",
  muted: "bg-muted text-muted-foreground",
  destructive: "bg-destructive/10 text-destructive",
};

export const StatCard = ({ label, value, unit, icon: Icon, tone = "primary", hint, badge, loading, className }: StatCardProps) => (
  <div className={cn("surface flex min-w-0 flex-col gap-3 p-4 sm:p-5 animate-fade-up", className)}>
    <div className="flex items-center justify-between gap-2">
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", toneClasses[tone])}>
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      {badge}
    </div>
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className="mt-1 font-display text-2xl font-bold text-foreground tabular sm:text-[1.75rem]">
          {value}
          {unit && <span className="ml-1 text-base font-semibold text-muted-foreground">{unit}</span>}
        </p>
      )}
      {hint && <div className="mt-1 truncate text-xs text-muted-foreground">{hint}</div>}
    </div>
  </div>
);
