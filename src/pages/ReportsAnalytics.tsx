import { useMemo, useState } from "react";
import { eachDayOfInterval, format, startOfDay, subDays } from "date-fns";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Clock, Download, Droplets, FileSpreadsheet, Gauge, ListChecks, Printer, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { EmptyState, ErrorState } from "@/components/common/States";
import { axisProps, chartTooltipStyle } from "@/components/common/ChartTooltip";
import { SoilMoistureIrrigationChart, type DailyPoint } from "@/components/SoilMoistureIrrigationChart";
import { SystemDecisionLogs } from "@/components/SystemDecisionLogs";
import { useIrrigationData, type IrrigationEvent, type SensorReading } from "@/hooks/useIrrigationData";
import { useSystemLogs } from "@/hooks/useSystemLogs";
import { useProfile } from "@/hooks/useProfile";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_THRESHOLD, PUMP_FLOW_LPM, normaliseLocation } from "@/lib/farm";

type Range = "7" | "30";

function toCsv(rows: Record<string, unknown>[]) {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const ReportsAnalytics = () => {
  const { events, readings, settings, loading, error } = useIrrigationData();
  const { logs } = useSystemLogs();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [range, setRange] = useState<Range>("7");

  const days = Number(range);
  const threshold = settings?.soil_moisture_threshold ?? DEFAULT_THRESHOLD;

  const report = useMemo(() => {
    const since = startOfDay(subDays(new Date(), days - 1)).getTime();
    const ev: IrrigationEvent[] = events.filter((e) => new Date(e.started_at).getTime() >= since);
    const rd: SensorReading[] = readings.filter((r) => new Date(r.recorded_at).getTime() >= since);
    const completed = ev.filter((e) => e.status === "completed");

    const water = completed.reduce((s, e) => s + (Number(e.water_used_liters) || 0), 0);
    const avgDuration = completed.length
      ? completed.reduce((s, e) => s + (e.duration_minutes ?? 0), 0) / completed.length
      : null;
    const avgMoisture = rd.length ? rd.reduce((s, r) => s + r.soil_moisture, 0) / rd.length : null;
    const belowThreshold = rd.length ? rd.filter((r) => r.soil_moisture < threshold).length / rd.length : null;

    const buckets = new Map<string, DailyPoint & { sum: number; n: number; manualL: number; autoL: number }>();
    for (const d of eachDayOfInterval({ start: new Date(since), end: new Date() })) {
      const key = format(d, "yyyy-MM-dd");
      buckets.set(key, { label: format(d, days > 7 ? "dd MMM" : "EEE"), moisture: null, runs: 0, manual: 0, automatic: 0, sum: 0, n: 0, manualL: 0, autoL: 0 });
    }
    for (const r of rd) {
      const b = buckets.get(format(new Date(r.recorded_at), "yyyy-MM-dd"));
      if (b) {
        b.sum += r.soil_moisture;
        b.n += 1;
      }
    }
    for (const e of ev) {
      const b = buckets.get(format(new Date(e.started_at), "yyyy-MM-dd"));
      if (!b) continue;
      b.runs += 1;
      const liters = Number(e.water_used_liters) || 0;
      if (e.trigger_type === "manual") {
        b.manual += 1;
        b.manualL += liters;
      } else {
        b.automatic += 1;
        b.autoL += liters;
      }
    }
    const daily = [...buckets.values()].map((b) => ({
      ...b,
      moisture: b.n ? Math.round(b.sum / b.n) : null,
      manualL: Math.round(b.manualL),
      autoL: Math.round(b.autoL),
    }));

    const since2 = since;
    const rangeLogs = logs.filter((l) => new Date(l.created_at).getTime() >= since2);
    const rainSkips = rangeLogs.filter((l) => l.decision_type === "rain_skip").length;

    return { ev, rd, completed, water, avgDuration, avgMoisture, belowThreshold, daily, rainSkips };
  }, [events, readings, logs, days, threshold]);

  const exportEvents = () => {
    if (report.ev.length === 0) return toast({ title: "Nothing to export", description: "No irrigation runs in this period." });
    download(
      `farmbuddy-irrigation-${range}d-${format(new Date(), "yyyyMMdd")}.csv`,
      toCsv(
        report.ev.map((e) => ({
          started_at: e.started_at,
          ended_at: e.ended_at,
          trigger: e.trigger_type,
          status: e.status,
          duration_minutes: e.duration_minutes,
          water_used_liters_estimated: e.water_used_liters,
          soil_moisture_before: e.soil_moisture_before,
          soil_moisture_after: e.soil_moisture_after,
        })),
      ),
    );
  };

  const exportReadings = () => {
    if (report.rd.length === 0) return toast({ title: "Nothing to export", description: "No sensor readings in this period." });
    download(
      `farmbuddy-readings-${range}d-${format(new Date(), "yyyyMMdd")}.csv`,
      toCsv(
        report.rd.map((r) => ({
          recorded_at: r.recorded_at,
          soil_moisture: r.soil_moisture,
          water_tank_level: r.water_tank_level,
          temperature: r.temperature,
          humidity: r.humidity,
        })),
      ),
    );
  };

  const hasWater = report.daily.some((d) => d.manualL + d.autoL > 0);

  return (
    <>
      <PageHeader
        title="Reports & analytics"
        description={`${normaliseLocation(profile?.location)} · ${format(subDays(new Date(), days - 1), "d MMM")} – ${format(new Date(), "d MMM yyyy")}`}
        actions={
          <ToggleGroup
            type="single"
            value={range}
            onValueChange={(v) => v && setRange(v as Range)}
            className="rounded-lg border bg-card p-0.5"
            aria-label="Report period"
          >
            {(["7", "30"] as Range[]).map((r) => (
              <ToggleGroupItem
                key={r}
                value={r}
                className="h-8 rounded-md px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                Last {r} days
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      {error && <ErrorState className="mb-6" title="Could not load report data" error={error} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Water used"
          icon={Droplets}
          tone="water"
          loading={loading}
          value={Math.round(report.water).toLocaleString()}
          unit="L"
          hint={`Estimated at ${PUMP_FLOW_LPM} L/min`}
        />
        <StatCard
          label="Irrigation runs"
          icon={Repeat}
          tone="primary"
          loading={loading}
          value={report.ev.length}
          hint={`${report.ev.filter((e) => e.trigger_type !== "manual").length} automatic · ${report.rainSkips} rain skips`}
        />
        <StatCard
          label="Avg run time"
          icon={Clock}
          tone="soil"
          loading={loading}
          value={report.avgDuration === null ? "–" : Math.round(report.avgDuration)}
          unit={report.avgDuration === null ? undefined : "min"}
          hint={`${report.completed.length} completed runs`}
        />
        <StatCard
          label="Avg soil moisture"
          icon={Gauge}
          tone="sun"
          loading={loading}
          value={report.avgMoisture === null ? "–" : Math.round(report.avgMoisture)}
          unit={report.avgMoisture === null ? undefined : "%"}
          hint={
            report.belowThreshold === null
              ? "No readings in period"
              : `${Math.round(report.belowThreshold * 100)}% of readings below ${threshold}%`
          }
        />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-2">
        <SoilMoistureIrrigationChart data={report.daily} threshold={threshold} />
        <SectionCard title="Water use by trigger" description="Daily litres, manual vs automatic (estimated)" icon={BarChart3}>
          {!hasWater ? (
            <EmptyState icon={Droplets} title="No water use recorded in this period" className="h-[260px]" />
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.daily} margin={{ top: 8, right: 0, left: -12, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis dataKey="label" minTickGap={16} {...axisProps} />
                  <YAxis tickFormatter={(v) => `${v}L`} allowDecimals={false} {...axisProps} />
                  <Tooltip {...chartTooltipStyle} formatter={(v: number, n: string) => [`${v} L`, n]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="autoL" name="Automatic" stackId="w" fill="hsl(var(--primary))" maxBarSize={28} isAnimationActive={false} />
                  <Bar dataKey="manualL" name="Manual" stackId="w" fill="hsl(var(--water))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-3">
        <SystemDecisionLogs className="xl:col-span-2" limit={50} />
        <SectionCard title="Export" description="Download the data behind this report" icon={ListChecks} className="print:hidden">
          <div className="flex flex-col gap-2" data-no-print>
            <Button onClick={exportEvents} variant="outline" className="justify-start gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" /> Irrigation runs (CSV)
            </Button>
            <Button onClick={exportReadings} variant="outline" className="justify-start gap-2">
              <Download className="h-4 w-4 text-primary" /> Sensor readings (CSV)
            </Button>
            <Button onClick={() => window.print()} className="justify-start gap-2">
              <Printer className="h-4 w-4" /> Print / save as PDF
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Water figures are estimates from run time × {PUMP_FLOW_LPM} L/min because no flow meter is fitted. Weather data: OpenWeatherMap.
          </p>
        </SectionCard>
      </div>
    </>
  );
};

export default ReportsAnalytics;
