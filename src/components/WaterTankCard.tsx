import { Container } from "lucide-react";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { SENSOR_MODE } from "@/lib/farm";
import { cn } from "@/lib/utils";

export const WaterTankCard = ({ percentage }: { percentage: number | null }) => {
  const low = percentage !== null && percentage < 25;
  return (
    <SectionCard
      title="Water tank"
      icon={Container}
      iconClassName="bg-water/10 text-water"
      action={<SourceBadge source={SENSOR_MODE === "hardware" ? "sensor" : "simulated"} />}
      bodyClassName="flex items-center justify-center"
    >
      {percentage === null ? (
        <EmptyState title="No tank reading" />
      ) : (
        <div className="flex items-center gap-5">
          <div className="relative h-32 w-20 overflow-hidden rounded-xl border-2 border-water/40 bg-water/5">
            <div
              className={cn("absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out", low ? "bg-sun/50" : "bg-water/40")}
              style={{ height: `${Math.max(0, Math.min(100, percentage))}%` }}
            />
            {[25, 50, 75].map((m) => (
              <span key={m} className="absolute left-0 h-px w-2 bg-water/40" style={{ bottom: `${m}%` }} />
            ))}
          </div>
          <div>
            <p className="font-display text-3xl font-bold tabular">{percentage}%</p>
            <p className={cn("text-xs font-medium", low ? "text-sun" : "text-muted-foreground")}>
              {low ? "Low: refill soon" : "Water level"}
            </p>
          </div>
        </div>
      )}
    </SectionCard>
  );
};
