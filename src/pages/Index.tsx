import { Link } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { ArrowRight, CloudRain, Power, Sprout, Thermometer, Droplet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SourceBadge } from "@/components/common/SourceBadge";
import { ErrorState } from "@/components/common/States";
import { DecisionCard } from "@/components/DecisionCard";
import { MoistureTrendChart } from "@/components/MoistureTrendChart";
import { SystemDecisionLogs } from "@/components/SystemDecisionLogs";
import { SensorSimulator } from "@/components/SensorSimulator";
import { WeatherOutlookCard } from "@/components/weather/WeatherOutlookCard";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { useWeather } from "@/hooks/useWeather";
import { DEFAULT_THRESHOLD, MOISTURE_BAND_META, SENSOR_MODE, forecastWindowHours, moistureBand, rainInWindow } from "@/lib/farm";
import { readLastCrop } from "@/lib/cropHistory";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const Index = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { latestReading, settings, activeEvent, loading, error } = useIrrigationData();
  const weather = useWeather();

  const name = profile?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "Farmer";
  const threshold = settings?.soil_moisture_threshold ?? DEFAULT_THRESHOLD;
  const windowHours = forecastWindowHours(settings?.forecast_duration);
  const rain = weather.data ? rainInWindow(weather.data.forecast, windowHours) : null;
  const band = latestReading ? MOISTURE_BAND_META[moistureBand(latestReading.soil_moisture, threshold)] : null;
  const lastCrop = user ? readLastCrop(user.id) : null;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${name}`}
        description={`${format(new Date(), "EEEE, d MMMM")} · ${weather.data?.location.name ?? weather.city}`}
        actions={<SensorSimulator />}
      />

      {error && <ErrorState className="mb-6" title="Could not load farm data" error={error} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Soil moisture"
          icon={Droplet}
          tone="water"
          loading={loading}
          value={latestReading ? latestReading.soil_moisture : "–"}
          unit={latestReading ? "%" : undefined}
          badge={<SourceBadge source={SENSOR_MODE === "hardware" ? "sensor" : "simulated"} />}
          hint={
            latestReading ? (
              <span>
                <span className={band?.className}>{band?.label}</span> ·{" "}
                {formatDistanceToNow(new Date(latestReading.recorded_at), { addSuffix: true })}
              </span>
            ) : (
              "No readings yet"
            )
          }
        />
        <StatCard
          label="Air temperature"
          icon={Thermometer}
          tone="sun"
          loading={weather.isLoading}
          value={weather.data ? Math.round(weather.data.current.temperature) : "–"}
          unit={weather.data ? "°C" : undefined}
          badge={<SourceBadge source="live" />}
          hint={weather.data ? `Humidity ${weather.data.current.humidity}% · feels ${Math.round(weather.data.current.feels_like ?? weather.data.current.temperature)}°` : "Weather unavailable"}
        />
        <StatCard
          label={`Rain · next ${windowHours}h`}
          icon={CloudRain}
          tone="water"
          loading={weather.isLoading}
          value={rain ? rain.mm : "–"}
          unit={rain ? "mm" : undefined}
          badge={<SourceBadge source="live" />}
          hint={rain ? `Max chance ${Math.round(rain.pop * 100)}%` : "Forecast unavailable"}
        />
        <StatCard
          label="Pump"
          icon={Power}
          tone={activeEvent ? "primary" : "muted"}
          loading={loading}
          value={activeEvent ? "Running" : "Idle"}
          hint={
            activeEvent
              ? `Started ${formatDistanceToNow(new Date(activeEvent.started_at), { addSuffix: true })}`
              : `Mode: ${settings?.operating_mode ?? "automatic"}`
          }
        />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-3">
        <DecisionCard className="xl:col-span-2" />
        <WeatherOutlookCard />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-3">
        <MoistureTrendChart className="xl:col-span-2" />
        <div className="flex flex-col gap-4 sm:gap-6">
          <section className="surface flex items-start gap-4 p-5 animate-fade-up">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf/10 text-leaf">
              <Sprout className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display font-semibold">Crop advisor</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {lastCrop
                  ? `Last recommendation: ${lastCrop.crop} (${Math.round(lastCrop.confidence * 100)}% model confidence, ${formatDistanceToNow(new Date(lastCrop.at), { addSuffix: true })})`
                  : "Get an ML crop recommendation from your soil type and local climate."}
              </p>
              <Button asChild variant="link" className="mt-1 h-auto p-0">
                <Link to="/crop-recommendation">
                  {lastCrop ? "Run again" : "Open crop advisor"} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </section>
          <SystemDecisionLogs limit={8} className="flex-1" />
        </div>
      </div>
    </>
  );
};

export default Index;
