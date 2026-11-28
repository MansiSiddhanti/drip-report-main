import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TrendingUp } from "lucide-react";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { axisProps, chartTooltipStyle } from "@/components/common/ChartTooltip";

export interface DailyPoint {
  label: string;
  moisture: number | null;
  runs: number;
  manual: number;
  automatic: number;
}

/** Daily average soil moisture against the number of irrigation runs. */
export const SoilMoistureIrrigationChart = ({ data, threshold }: { data: DailyPoint[]; threshold: number }) => {
  const hasData = data.some((d) => d.moisture !== null || d.runs > 0);
  return (
    <SectionCard title="Soil moisture vs irrigation" description="Daily average moisture and irrigation runs" icon={TrendingUp}>
      {!hasData ? (
        <EmptyState title="No data in this period" className="h-[260px]" />
      ) : (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 0, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="label" minTickGap={16} {...axisProps} />
              <YAxis yAxisId="m" domain={[0, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} />
              <YAxis yAxisId="r" orientation="right" allowDecimals={false} {...axisProps} />
              <Tooltip
                {...chartTooltipStyle}
                formatter={(v: number, name: string) => (name === "Avg moisture" ? [`${v}%`, name] : [v, name])}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <ReferenceLine yAxisId="m" y={threshold} stroke="hsl(var(--sun))" strokeDasharray="5 4" />
              <Bar yAxisId="r" dataKey="runs" name="Irrigation runs" fill="hsl(var(--primary))" fillOpacity={0.25} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
              <Line
                yAxisId="m"
                type="monotone"
                dataKey="moisture"
                name="Avg moisture"
                stroke="hsl(var(--water))"
                strokeWidth={2.25}
                dot={{ r: 2.5, strokeWidth: 0, fill: "hsl(var(--water))" }}
                connectNulls
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  );
};
