import { useEffect, useState } from "react";
import { Power } from "lucide-react";
import { SectionCard } from "@/components/common/SectionCard";
import type { IrrigationEvent } from "@/hooks/useIrrigationData";
import { estimateWaterLiters } from "@/lib/farm";
import { cn } from "@/lib/utils";

function useElapsed(startedAt: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  return startedAt ? Math.max(0, now - new Date(startedAt).getTime()) : 0;
}

export const PumpStatusCard = ({ activeEvent, plannedMinutes }: { activeEvent: IrrigationEvent | null; plannedMinutes?: number }) => {
  const isOn = !!activeEvent;
  const elapsedMs = useElapsed(activeEvent?.started_at ?? null);
  const mm = Math.floor(elapsedMs / 60000);
  const ss = Math.floor((elapsedMs % 60000) / 1000);

  return (
    <SectionCard title="Pump" icon={Power} iconClassName={isOn ? "bg-primary/15 text-primary" : undefined} bodyClassName="flex items-center justify-center">
      <div className="flex items-center gap-5">
        <div className="relative flex h-20 w-20 items-center justify-center">
          {isOn && <span className="absolute inset-0 animate-ping rounded-full bg-primary/20 [animation-duration:2s]" />}
          <span
            className={cn(
              "relative flex h-20 w-20 items-center justify-center rounded-full transition-colors",
              isOn ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <Power className="h-8 w-8" aria-hidden />
          </span>
        </div>
        <div>
          <p className="font-display text-2xl font-bold">{isOn ? "Running" : "Idle"}</p>
          {isOn ? (
            <div className="text-xs text-muted-foreground">
              <p className="tabular">
                {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
                {plannedMinutes && activeEvent?.trigger_type === "automatic" ? ` of ${plannedMinutes} min` : ""}
              </p>
              <p className="capitalize">
                {activeEvent?.trigger_type} · ~{Math.round(estimateWaterLiters(elapsedMs / 60000))} L
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Pump is switched off</p>
          )}
        </div>
      </div>
    </SectionCard>
  );
};
