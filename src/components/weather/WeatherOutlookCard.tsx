import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { ArrowRight, CloudSun, Droplets, Wind } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { ErrorState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { WeatherIcon } from "./WeatherIcon";
import { useWeather } from "@/hooks/useWeather";

export const WeatherOutlookCard = ({ className }: { className?: string }) => {
  const { data, isLoading, error, refetch, city } = useWeather();

  return (
    <SectionCard
      title={`Weather · ${data?.location.name ?? city}`}
      icon={CloudSun}
      iconClassName="bg-sun/10 text-sun"
      action={<SourceBadge source="live" />}
      className={className}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-20" />
        </div>
      ) : error || !data ? (
        <ErrorState title="Weather unavailable" error={error} onRetry={() => refetch()} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <WeatherIcon condition={data.current.condition} icon={data.current.icon} className="h-12 w-12" />
            <div className="min-w-0">
              <p className="font-display text-3xl font-bold tabular">{Math.round(data.current.temperature)}°C</p>
              <p className="truncate text-sm capitalize text-muted-foreground">{data.current.description}</p>
            </div>
            <div className="ml-auto space-y-1 text-right text-xs text-muted-foreground">
              <p className="flex items-center justify-end gap-1">
                <Droplets className="h-3.5 w-3.5 text-water" /> {data.current.humidity}%
              </p>
              <p className="flex items-center justify-end gap-1">
                <Wind className="h-3.5 w-3.5" /> {data.current.wind_speed.toFixed(1)} m/s
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-5 gap-1.5">
            {data.daily.slice(0, 5).map((d, i) => (
              <li key={d.date} className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 px-1 py-2 text-center">
                <span className="text-[11px] font-medium text-muted-foreground">{i === 0 ? "Today" : format(parseISO(d.date), "EEE")}</span>
                <WeatherIcon condition={d.condition} className="h-5 w-5" />
                <span className="text-xs font-semibold tabular">{Math.round(d.temp_max)}°</span>
                <span className="text-[10px] tabular text-water">{d.rain_mm > 0 ? `${d.rain_mm}mm` : "–"}</span>
              </li>
            ))}
          </ul>
          <Link to="/weather" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            Full forecast <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </SectionCard>
  );
};
