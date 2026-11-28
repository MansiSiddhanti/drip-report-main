import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { axisProps, chartTooltipStyle } from "@/components/common/ChartTooltip";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { DEFAULT_THRESHOLD, SENSOR_MODE } from "@/lib/farm";

export const MoistureTrendChart = ({ hours = 24, className }: { hours?: number; className?: string }) => {
  const { readings, settings, loading } = useIrrigationData();
  const threshold = settings?.soil_moisture_threshold ?? DEFAULT_THRESHOLD;

  const data = useMemo(() => {
    const since = Date.now() - hours * 3600_000;
    return readings
      .filter((r) => new Date(r.recorded_at).getTime() >= since)
      .slice()
      .reverse()
      .map((r) => ({ t: new Date(r.recorded_at).getTime(), moisture: r.soil_moisture }));
  }, [readings, hours]);

  const change = data.length > 1 ? data[data.length - 1].moisture - data[0].moisture : null;

  return (
    <SectionCard
      title={`Soil moisture · last ${hours}h`}
      description={
        change === null
          ? `Threshold ${threshold}%`
          : `${change >= 0 ? "Up" : "Down"} ${Math.abs(change)} pts over this period · threshold ${threshold}%`
      }
      icon={Activity}
      action={<SourceBadge source={SENSOR_MODE === "hardware" ? "sensor" : "simulated"} />}
      className={className}
    >
      {loading ? (
        <Skeleton className="h-[240px] w-full" />
      ) : data.length < 2 ? (
        <EmptyState
          title="Not enough readings yet"
          description={`At least two readings in the last ${hours} hours are needed to draw a trend.`}
          className="h-[240px]"
        />
      ) : (
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--water))" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="hsl(var(--water))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t) => format(t, hours > 48 ? "dd MMM" : "HH:mm")}
                minTickGap={28}
                {...axisProps}
              />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} />
              <Tooltip
                {...chartTooltipStyle}
                labelFormatter={(t) => format(Number(t), "dd MMM, HH:mm")}
                formatter={(v: number) => [`${v}%`, "Soil moisture"]}
              />
              <ReferenceLine
                y={threshold}
                stroke="hsl(var(--sun))"
                strokeDasharray="5 4"
                label={{ value: "Threshold", position: "insideTopRight", fontSize: 10, fill: "hsl(var(--sun))" }}
              />
              <Area
                type="monotone"
                dataKey="moisture"
                stroke="hsl(var(--water))"
                strokeWidth={2.25}
                fill="url(#moistureFill)"
                dot={data.length <= 24 ? { r: 2.5, fill: "hsl(var(--water))", strokeWidth: 0 } : false}
                activeDot={{ r: 5 }}
                isAnimationActive={data.length < 200}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  );
};
