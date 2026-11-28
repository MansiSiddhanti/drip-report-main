import { useEffect, useMemo, useRef } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getIrrigationDecision, type IrrigationDecisionInput } from "@/lib/api";
import { DEFAULT_DURATION, DEFAULT_THRESHOLD, forecastWindowHours, rainInWindow } from "@/lib/farm";
import { useIrrigationData } from "./useIrrigationData";
import { useWeather } from "./useWeather";
import { useAlerts } from "./useAlerts";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";

/**
 * Builds the decision-engine input from the latest sensor reading, live weather
 * and the user's settings, and asks the backend for a recommendation.
 */
export const useIrrigationDecision = () => {
  const { latestReading, settings } = useIrrigationData();
  const weather = useWeather();

  const windowHours = forecastWindowHours(settings?.forecast_duration);

  const input: IrrigationDecisionInput | null = useMemo(() => {
    if (!latestReading) return null;
    const live = weather.data?.current;
    const rain = weather.data ? rainInWindow(weather.data.forecast, windowHours) : null;
    return {
      soil_moisture: latestReading.soil_moisture,
      temperature: live?.temperature ?? latestReading.temperature ?? null,
      humidity: live?.humidity ?? latestReading.humidity ?? null,
      rain_forecast_mm: rain?.mm ?? 0,
      rain_probability: rain ? Math.round(rain.pop * 100) / 100 : null,
      threshold: settings?.soil_moisture_threshold ?? DEFAULT_THRESHOLD,
      skip_if_rain: settings?.skip_if_rain ?? true,
      base_duration_min: settings?.irrigation_duration ?? DEFAULT_DURATION,
    };
  }, [latestReading, weather.data, settings, windowHours]);

  const query = useQuery({
    queryKey: ["irrigation-decision", input],
    queryFn: ({ signal }) => getIrrigationDecision(input!, signal),
    enabled: !!input && !weather.isLoading,
    staleTime: Infinity, // deterministic for a given input
    placeholderData: keepPreviousData,
    retry: 1,
  });

  return {
    decision: query.data ?? null,
    isFetching: query.isFetching,
    isLoading: query.isLoading || (weather.isLoading && !!latestReading),
    error: query.error,
    input,
    windowHours,
    weatherAvailable: !!weather.data,
    readingId: latestReading?.id ?? null,
    isCurrent: !query.isPlaceholderData,
  };
};

const HANDLED_KEY = "farmbuddy:last-handled-reading";
const FRESH_READING_MS = 30 * 60_000;

function readHandled(uid: string): string | null {
  try {
    return localStorage.getItem(`${HANDLED_KEY}:${uid}`);
  } catch {
    return null;
  }
}
function writeHandled(uid: string, id: string) {
  try {
    localStorage.setItem(`${HANDLED_KEY}:${uid}`, id);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Acts on each new sensor reading according to the operating mode:
 *  - automatic: starts irrigation when the engine says ON, stops after the configured duration
 *  - all modes: records rain-skip decisions and raises in-app alerts for critically dry soil
 * Runs once, in the app layout. Automation only runs while FarmBuddy is open in a browser.
 */
export const useFarmAutomation = () => {
  const { user } = useAuth();
  const { latestReading, settings, activeEvent, startIrrigation, stopIrrigation, logDecision } = useIrrigationData();
  const { decision, readingId, isCurrent } = useIrrigationDecision();
  const { createAlert } = useAlerts();
  const busy = useRef(false);

  // React to a new reading once.
  useEffect(() => {
    if (!user || !decision || !latestReading || !settings || !isCurrent || readingId !== latestReading.id) return;
    if (busy.current || readHandled(user.id) === latestReading.id) return;
    if (Date.now() - new Date(latestReading.recorded_at).getTime() > FRESH_READING_MS) return;

    busy.current = true;
    writeHandled(user.id, latestReading.id);

    (async () => {
      // Idempotency across tabs/devices: skip if any client already acted on this reading.
      const { data: existing, error: checkError } = await supabase
        .from("system_decision_logs")
        .select("id")
        .eq("user_id", user.id)
        .eq("details->>reading_id", latestReading.id)
        .limit(1);
      if (checkError || (existing && existing.length > 0)) return;

      const readingId = latestReading.id;
      const mode = settings.operating_mode;
      if (decision.irrigation === "ON" && !activeEvent) {
        if (mode === "automatic") {
          await startIrrigation("automatic", { silent: false, reason: decision.reason, readingId });
        } else {
          await logDecision("irrigation_recommended", `Irrigation recommended: ${decision.reason}`, {
            soil_moisture: latestReading.soil_moisture,
            mode,
            reading_id: readingId,
          });
        }
        if (decision.urgency === "high" && settings.app_alerts) {
          await createAlert("warning", "Soil critically dry", decision.reason);
        }
      } else if (decision.irrigation === "OFF" && decision.reason.startsWith("Rain expected")) {
        await logDecision("rain_skip", `Irrigation skipped: ${decision.reason}`, {
          soil_moisture: latestReading.soil_moisture,
          reading_id: readingId,
        });
        if (settings.app_alerts) await createAlert("info", "Irrigation skipped", decision.reason);
      }
    })().finally(() => {
      busy.current = false;
    });
  }, [user, decision, latestReading, settings, activeEvent, isCurrent, readingId, startIrrigation, logDecision, createAlert]);

  // Stop automatic runs after the configured duration.
  useEffect(() => {
    if (!activeEvent || activeEvent.trigger_type !== "automatic" || !settings) return;
    const durationMs = settings.irrigation_duration * 60_000;
    const remaining = new Date(activeEvent.started_at).getTime() + durationMs - Date.now();
    const timer = setTimeout(
      () => stopIrrigation({ maxMinutes: settings.irrigation_duration, reason: "configured duration reached" }),
      Math.max(0, remaining),
    );
    return () => clearTimeout(timer);
  }, [activeEvent, settings, stopIrrigation]);
};
