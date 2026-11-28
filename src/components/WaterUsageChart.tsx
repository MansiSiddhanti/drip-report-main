import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, startOfDay, subDays } from "date-fns";
import { Droplets } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { axisProps, chartTooltipStyle } from "@/components/common/ChartTooltip";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { PUMP_FLOW_LPM } from "@/lib/farm";

export const WaterUsageChart = ({ className }: { className?: string }) => {
  const { events, loading } = useIrrigationData();

  const data = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = startOfDay(subDays(new Date(), 6 - i));
      return { key: format(d, "yyyy-MM-dd"), day: format(d, "EEE"), usage: 0 };
    });
    const index = new Map(days.map((d, i) => [d.key, i]));
    for (const e of events) {
      if (!e.water_used_liters) continue;
      const i = index.get(format(new Date(e.started_at), "yyyy-MM-dd"));
      if (i !== undefined) days[i].usage += Number(e.water_used_liters);
    }
    return days.map((d) => ({ ...d, usage: Math.round(d.usage) }));
  }, [events]);

  const total = data.reduce((s, d) => s + d.usage, 0);

  return (
    <SectionCard
      title="Water usage · last 7 days"
      description={`Total ${total.toLocaleString()} L (estimated at ${PUMP_FLOW_LPM} L/min)`}
      icon={Droplets}
      iconClassName="bg-water/10 text-water"
      className={className}
    >
      {loading ? (
        <Skeleton className="h-[240px] w-full" />
      ) : total === 0 ? (
        <EmptyState
          icon={Droplets}
          title="No completed irrigation this week"
          description="Water usage appears here after an irrigation run is stopped."
          className="h-[240px]"
        />
      ) : (
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="day" {...axisProps} />
              <YAxis tickFormatter={(v) => `${v}L`} allowDecimals={false} {...axisProps} />
              <Tooltip {...chartTooltipStyle} formatter={(v: number) => [`${v} L`, "Water used"]} />
              <Bar dataKey="usage" fill="hsl(var(--water))" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  );
};
