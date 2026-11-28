import { ArrowDown, ArrowUp, BrainCircuit, CheckCircle2, Droplets, Loader2, Minus, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState, ErrorState } from "@/components/common/States";
import { useIrrigationDecision } from "@/hooks/useIrrigationDecision";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { cn } from "@/lib/utils";

const URGENCY = {
  high: { label: "High priority", className: "bg-destructive/10 text-destructive" },
  medium: { label: "Recommended", className: "bg-sun/15 text-sun" },
  low: { label: "Optional", className: "bg-water/10 text-water" },
  none: { label: "No action", className: "bg-primary/10 text-primary" },
} as const;

const MODE_LABEL: Record<string, string> = {
  automatic: "Automatic mode: FarmBuddy acts on this decision",
  "semi-automatic": "Semi-automatic mode: confirm to start",
  manual: "Manual mode: advice only",
};

export const DecisionCard = ({ className }: { className?: string }) => {
  const { decision, isLoading, error, isFetching, weatherAvailable, windowHours } = useIrrigationDecision();
  const { latestReading, activeEvent, settings, startIrrigation } = useIrrigationData();
  const mode = settings?.operating_mode ?? "automatic";

  let body;
  if (!latestReading) {
    body = (
      <EmptyState
        icon={Droplets}
        title="Waiting for a soil reading"
        description="The decision engine needs at least one soil-moisture reading."
      />
    );
  } else if (isLoading) {
    body = (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  } else if (error || !decision) {
    body = <ErrorState title="Decision engine unavailable" error={error} />;
  } else {
    const on = decision.irrigation === "ON";
    const urgency = URGENCY[decision.urgency];
    body = (
      <div className="space-y-4">
        <div
          className={cn(
            "flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between",
            on ? "bg-water/10" : "bg-primary/[0.07]",
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                on ? "bg-water text-white" : "bg-primary text-primary-foreground",
              )}
            >
              {on ? <Droplets className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-lg font-bold">{on ? "Irrigate now" : "No irrigation needed"}</p>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", urgency.className)}>{urgency.label}</span>
              </div>
              <p className="text-sm text-muted-foreground">{decision.reason}</p>
            </div>
          </div>
          {on && (
            <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
              <span className="inline-flex items-center gap-1 text-sm font-medium tabular">
                <Timer className="h-4 w-4 text-muted-foreground" /> {decision.recommended_duration_min} min
              </span>
              {!activeEvent && mode !== "automatic" && (
                <Button size="sm" onClick={() => startIrrigation("manual", { reason: "accepted recommendation" })}>
                  Start irrigation
                </Button>
              )}
              {activeEvent && <span className="text-xs font-medium text-primary">Pump running</span>}
            </div>
          )}
        </div>

        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {decision.factors.map((f) => {
            const Icon = f.impact === "increase" ? ArrowUp : f.impact === "decrease" ? ArrowDown : Minus;
            return (
              <li key={f.name} className="rounded-lg border bg-background/50 p-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{f.name}</p>
                <p className="mt-0.5 font-display text-lg font-bold tabular">
                  {f.value}
                  <span className="ml-0.5 text-xs font-semibold text-muted-foreground">{f.unit}</span>
                </p>
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Icon
                    className={cn(
                      "h-3 w-3 shrink-0",
                      f.impact === "increase" && "text-water",
                      f.impact === "decrease" && "text-primary",
                    )}
                    aria-label={f.impact === "increase" ? "Pushes towards irrigating" : f.impact === "decrease" ? "Pushes against irrigating" : "Neutral"}
                  />
                  <span className="truncate">{f.note}</span>
                </p>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          {MODE_LABEL[mode] ?? ""}. Rain window: next {windowHours}h
          {!weatherAvailable && " (weather unavailable: using sensor values only)"}.
        </p>
      </div>
    );
  }

  return (
    <SectionCard
      title="Irrigation decision"
      description="Rule-based engine using soil, weather and forecast"
      icon={BrainCircuit}
      className={className}
      action={isFetching ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Updating" /> : null}
    >
      {body}
    </SectionCard>
  );
};
