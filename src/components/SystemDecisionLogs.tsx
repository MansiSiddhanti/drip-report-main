import { format } from "date-fns";
import { BellRing, CloudRain, History, Power, PowerOff, Settings2, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { useSystemLogs } from "@/hooks/useSystemLogs";
import { cn } from "@/lib/utils";

const LOG_STYLE: Record<string, { icon: typeof History; className: string }> = {
  irrigation_started: { icon: Power, className: "bg-primary/10 text-primary" },
  irrigation_stopped: { icon: PowerOff, className: "bg-muted text-muted-foreground" },
  irrigation_recommended: { icon: Sparkles, className: "bg-water/10 text-water" },
  rain_skip: { icon: CloudRain, className: "bg-water/10 text-water" },
  settings_changed: { icon: Settings2, className: "bg-sun/10 text-sun" },
  auto_trigger: { icon: BellRing, className: "bg-primary/10 text-primary" },
};

export const SystemDecisionLogs = ({ limit = 20, className }: { limit?: number; className?: string }) => {
  const { logs, loading } = useSystemLogs();

  return (
    <SectionCard title="Activity log" description="Every decision and action, newest first" icon={History} className={className}>
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState icon={History} title="No activity yet" description="Irrigation runs, rain skips and settings changes are recorded here." />
      ) : (
        <ol className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
          {logs.slice(0, limit).map((log) => {
            const style = LOG_STYLE[log.decision_type] ?? { icon: History, className: "bg-muted text-muted-foreground" };
            const Icon = style.icon;
            return (
              <li key={log.id} className="flex items-start gap-3 rounded-lg p-2 hover:bg-muted/50">
                <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", style.className)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-foreground">{log.description}</p>
                  <p className="text-[11px] text-muted-foreground">{format(new Date(log.created_at), "dd MMM, h:mm a")}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </SectionCard>
  );
};
