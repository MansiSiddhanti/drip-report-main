import { formatDistanceToNow } from "date-fns";
import { AlertCircle, AlertTriangle, Bell, CheckCheck, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { useAlerts, type Alert } from "@/hooks/useAlerts";
import { cn } from "@/lib/utils";

const STYLES: Record<Alert["alert_type"], { icon: typeof Info; className: string }> = {
  critical: { icon: AlertCircle, className: "bg-destructive/10 text-destructive" },
  warning: { icon: AlertTriangle, className: "bg-sun/15 text-sun" },
  info: { icon: Info, className: "bg-water/10 text-water" },
};

export const AlertList = ({ limit = 5, compact = false }: { limit?: number; compact?: boolean }) => {
  const { alerts, loading, markAsRead } = useAlerts();

  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }
  if (alerts.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="No alerts"
        description="Alerts appear here when the decision engine detects dry soil or skips irrigation for rain."
        className={compact ? "py-6" : undefined}
      />
    );
  }

  return (
    <ul className="space-y-1.5">
      {alerts.slice(0, limit).map((alert) => {
        const { icon: Icon, className } = STYLES[alert.alert_type] ?? STYLES.info;
        return (
          <li key={alert.id}>
            <button
              type="button"
              onClick={() => !alert.is_read && markAsRead(alert.id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-muted/70",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                alert.is_read && "opacity-60",
              )}
            >
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", className)}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">{alert.title}</span>
                <span className="block text-xs text-muted-foreground">{alert.message}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground/80">
                  {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                </span>
              </span>
              {!alert.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export const AlertsCard = () => {
  const { unreadCount, markAllAsRead } = useAlerts();
  return (
    <SectionCard
      title="Alerts"
      icon={Bell}
      description={unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
      action={
        unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={markAllAsRead} className="h-8 gap-1.5 text-xs">
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        )
      }
    >
      <AlertList />
    </SectionCard>
  );
};
