import { useMemo } from "react";
import { Link } from "react-router-dom";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Cloud,
  CloudRain,
  Droplets,
  Gauge,
  LineChart as LineChartIcon,
  MapPin,
  RefreshCw,
  Thermometer,
  Umbrella,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { ErrorState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { axisProps, chartTooltipStyle } from "@/components/common/ChartTooltip";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import { useWeather } from "@/hooks/useWeather";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { forecastWindowHours, rainInWindow } from "@/lib/farm";
import { cn } from "@/lib/utils";

const Metric = ({ icon: Icon, label, value, className }: { icon: typeof Droplets; label: string; value: string; className?: string }) => (
  <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
    <Icon className={cn("h-5 w-5 shrink-0", className)} aria-hidden />
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate font-semibold tabular">{value}</p>
    </div>
  </div>
);

const WeatherForecast = () => {
  const { data, isLoading, error, refetch, isFetching, city } = useWeather();
  const { settings } = useIrrigationData();
  const windowHours = forecastWindowHours(settings?.forecast_duration);
  const skipIfRain = settings?.skip_if_rain ?? true;

  const chartData = useMemo(
    () =>
      (data?.forecast ?? []).map((f) => ({
        t: f.timestamp * 1000,
        temp: Math.round(f.temp * 10) / 10,
        rain: f.rain,
        pop: Math.round(f.pop * 100),
      })),
    [data],
  );

  const rain = data ? rainInWindow(data.forecast, windowHours) : null;
  const rainExpected = !!rain && (rain.mm >= 2 || (rain.pop >= 0.6 && rain.mm > 0));

  return (
    <>
      <PageHeader
        title="Weather forecast"
        description="Live conditions and the outlook that drives irrigation decisions"
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-2">
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} /> Refresh
          </Button>
        }
      />

      <div className="surface mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm sm:mb-6">
        <span className="flex items-center gap-1.5 font-medium">
          <MapPin className="h-4 w-4 text-primary" /> {data?.location.name ?? city}
        </span>
        {data && (
          <span className="text-muted-foreground">
            Updated {formatDistanceToNow(new Date(data.last_updated * 1000), { addSuffix: true })}
            {data.stale && " (provider unreachable: showing last known data)"}
          </span>
        )}
        <Link to="/settings" className="ml-auto text-xs font-medium text-primary hover:underline">
          Change location
        </Link>
        <SourceBadge source="live" />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      ) : error || !data ? (
        <ErrorState title="Weather data is unavailable" error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
            <SectionCard title="Current conditions" icon={Thermometer} iconClassName="bg-sun/10 text-sun" className="lg:col-span-2">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <WeatherIcon condition={data.current.condition} icon={data.current.icon} className="h-16 w-16" />
                  <div>
                    <p className="font-display text-5xl font-bold tabular">{Math.round(data.current.temperature)}°</p>
                    <p className="text-sm capitalize text-muted-foreground">
                      {data.current.description} · feels {Math.round(data.current.feels_like ?? data.current.temperature)}°
                    </p>
                  </div>
                </div>
                <div className="grid flex-1 grid-cols-2 gap-2">
                  <Metric icon={Droplets} label="Humidity" value={`${data.current.humidity}%`} className="text-water" />
                  <Metric icon={Wind} label="Wind" value={`${data.current.wind_speed.toFixed(1)} m/s`} className="text-muted-foreground" />
                  <Metric icon={Cloud} label="Cloud cover" value={`${data.current.clouds}%`} className="text-muted-foreground" />
                  <Metric
                    icon={Gauge}
                    label="Pressure"
                    value={data.current.pressure ? `${data.current.pressure} hPa` : "–"}
                    className="text-muted-foreground"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard title={`Rain outlook · next ${windowHours}h`} icon={Umbrella} iconClassName="bg-water/10 text-water">
              <div
                className={cn(
                  "flex items-start gap-3 rounded-xl p-4",
                  rainExpected ? "bg-water/10" : "bg-primary/[0.07]",
                )}
              >
                {rainExpected ? (
                  <CloudRain className="h-8 w-8 shrink-0 text-water" />
                ) : (
                  <CheckCircle2 className="h-8 w-8 shrink-0 text-primary" />
                )}
                <div>
                  <p className="font-display text-lg font-bold">{rainExpected ? "Rain expected" : "No significant rain"}</p>
                  <p className="text-sm text-muted-foreground">
                    {rain!.mm} mm forecast · max {Math.round(rain!.pop * 100)}% chance
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {rainExpected
                  ? skipIfRain
                    ? "Irrigation will be skipped unless the soil is critically dry."
                    : "Rain-skip is off in Settings, so irrigation continues on soil moisture alone."
                  : "Irrigation decisions rely on soil moisture and temperature."}
              </p>
              {data.alerts.length > 0 && (
                <ul className="mt-4 space-y-1.5">
                  {data.alerts.map((a) => (
                    <li key={a} className="flex items-center gap-2 text-sm">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-sun" /> {a}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <SectionCard title="5-day forecast" icon={CalendarDays} className="mt-4 sm:mt-6">
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {data.daily.map((d, i) => (
                <li key={d.date} className="flex flex-col items-center gap-1.5 rounded-xl border bg-background/60 p-3 text-center">
                  <span className="text-xs font-semibold">{i === 0 ? "Today" : format(parseISO(d.date), "EEE d MMM")}</span>
                  <WeatherIcon condition={d.condition} className="h-8 w-8" />
                  <span className="text-sm font-semibold tabular">
                    {Math.round(d.temp_max)}° <span className="font-normal text-muted-foreground">/ {Math.round(d.temp_min)}°</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{d.condition}</span>
                  <span className="flex items-center gap-1 text-[11px] tabular text-water">
                    <Droplets className="h-3 w-3" />
                    {d.rain_mm} mm · {Math.round(d.pop * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            title="Next 72 hours"
            description="Temperature (line), rainfall per 3h (bars)"
            icon={LineChartIcon}
            className="mt-4 sm:mt-6"
          >
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 0, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="t"
                    type="number"
                    scale="time"
                    domain={["dataMin", "dataMax"]}
                    tickFormatter={(t) => format(t, "EEE HH:mm")}
                    minTickGap={40}
                    {...axisProps}
                  />
                  <YAxis yAxisId="temp" tickFormatter={(v) => `${v}°`} domain={["dataMin - 2", "dataMax + 2"]} allowDecimals={false} {...axisProps} />
                  <YAxis yAxisId="rain" orientation="right" tickFormatter={(v) => `${v}mm`} domain={[0, (max: number) => Math.max(5, Math.ceil(max))]} {...axisProps} />
                  <Tooltip
                    {...chartTooltipStyle}
                    labelFormatter={(t) => format(Number(t), "EEE d MMM, HH:mm")}
                    formatter={(v: number, name: string) =>
                      name === "temp" ? [`${v} °C`, "Temperature"] : name === "rain" ? [`${v} mm`, "Rain"] : [`${v}%`, "Chance of rain"]
                    }
                  />
                  <Bar yAxisId="rain" dataKey="rain" fill="hsl(var(--water))" fillOpacity={0.55} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Line yAxisId="temp" type="monotone" dataKey="temp" stroke="hsl(var(--sun))" strokeWidth={2.25} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </>
      )}
    </>
  );
};

export default WeatherForecast;
