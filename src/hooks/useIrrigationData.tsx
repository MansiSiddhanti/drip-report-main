import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useAuth } from "./useAuth";
import { useToast } from "./use-toast";
import { estimateWaterLiters } from "@/lib/farm";

export interface SensorReading {
  id: string;
  soil_moisture: number;
  water_tank_level: number;
  temperature: number | null;
  humidity: number | null;
  recorded_at: string;
}

export interface IrrigationEvent {
  id: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  water_used_liters: number | null;
  trigger_type: string;
  soil_moisture_before: number | null;
  soil_moisture_after: number | null;
  status: string;
}

export interface IrrigationSettings {
  id: string;
  soil_moisture_threshold: number;
  irrigation_duration: number;
  crop_type: string;
  operating_mode: string;
  skip_if_rain: boolean;
  forecast_duration: string;
  weather_source: string;
  sms_alerts: boolean;
  app_alerts: boolean;
  email_alerts: boolean;
}

export type TriggerType = "manual" | "automatic" | "scheduled";

export const queryKeys = {
  readings: (uid?: string) => ["sensor_readings", uid] as const,
  events: (uid?: string) => ["irrigation_events", uid] as const,
  settings: (uid?: string) => ["irrigation_settings", uid] as const,
  alerts: (uid?: string) => ["alerts", uid] as const,
  logs: (uid?: string) => ["system_decision_logs", uid] as const,
  profile: (uid?: string) => ["profile", uid] as const,
};

/** History window kept in memory; enough for the 30-day reports. */
const HISTORY_DAYS = 30;

const READING_COLUMNS = "id, soil_moisture, water_tank_level, temperature, humidity, recorded_at";

/** Readings, newest first. Shared cache: every component reuses one request. */
export const useSensorReadings = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.readings(user?.id),
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sensor_readings")
        .select(READING_COLUMNS)
        .eq("user_id", user!.id)
        .gte("recorded_at", subDays(new Date(), HISTORY_DAYS).toISOString())
        .order("recorded_at", { ascending: false })
        .limit(2000);
      if (error) throw error;
      return (data ?? []) as SensorReading[];
    },
  });
};

export const useIrrigationEvents = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.events(user?.id),
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("irrigation_events")
        .select("*")
        .eq("user_id", user!.id)
        .or(`started_at.gte."${subDays(new Date(), HISTORY_DAYS).toISOString()}",status.eq.running`)
        .order("started_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as IrrigationEvent[];
    },
  });
};

export const useIrrigationSettings = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.settings(user?.id),
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("irrigation_settings")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as IrrigationSettings | null;
    },
  });
};

export const useIrrigationData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const readingsQuery = useSensorReadings();
  const eventsQuery = useIrrigationEvents();
  const settingsQuery = useIrrigationSettings();

  const readings = useMemo(() => readingsQuery.data ?? [], [readingsQuery.data]);
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const settings = settingsQuery.data ?? null;
  const latestReading = readings[0] ?? null;
  const activeEvent = useMemo(() => events.find((e) => e.status === "running") ?? null, [events]);

  const logDecision = useCallback(
    async (decisionType: string, description: string, details?: Json) => {
      if (!user) return;
      const { error } = await supabase
        .from("system_decision_logs")
        .insert({ user_id: user.id, decision_type: decisionType, description, details });
      if (error) console.error("Error writing decision log:", error);
      queryClient.invalidateQueries({ queryKey: queryKeys.logs(user.id) });
    },
    [user, queryClient],
  );

  const startIrrigation = useCallback(
    async (triggerType: TriggerType = "manual", opts: { silent?: boolean; reason?: string; readingId?: string } = {}) => {
      if (!user) return;
      try {
        // Guard against duplicate running events (e.g. two open tabs).
        const { data: running, error: runningError } = await supabase
          .from("irrigation_events")
          .select("id")
          .eq("user_id", user.id)
          .eq("status", "running")
          .limit(1);
        if (runningError) throw runningError;
        if (running && running.length > 0) {
          await queryClient.invalidateQueries({ queryKey: queryKeys.events(user.id) });
          if (!opts.silent) toast({ title: "Already running", description: "Irrigation is already in progress." });
          return;
        }

        const { data, error } = await supabase
          .from("irrigation_events")
          .insert({
            user_id: user.id,
            trigger_type: triggerType,
            soil_moisture_before: latestReading?.soil_moisture ?? null,
            status: "running",
          })
          .select()
          .single();
        if (error) throw error;

        queryClient.setQueryData<IrrigationEvent[]>(queryKeys.events(user.id), (prev = []) =>
          prev.some((e) => e.id === data.id) ? prev : [data as IrrigationEvent, ...prev],
        );

        await logDecision(
          "irrigation_started",
          `Irrigation started (${triggerType})${opts.reason ? `: ${opts.reason}` : ""}`,
          { soil_moisture: latestReading?.soil_moisture ?? null, trigger: triggerType, reading_id: opts.readingId ?? null },
        );

        if (!opts.silent) {
          toast({ title: "Irrigation started", description: "The pump has been switched on." });
        }
        return data as IrrigationEvent;
      } catch (error) {
        console.error("Error starting irrigation:", error);
        toast({ title: "Could not start irrigation", description: "Please try again.", variant: "destructive" });
      }
    },
    [user, latestReading, queryClient, toast, logDecision],
  );

  const stopIrrigation = useCallback(
    async (opts: { silent?: boolean; maxMinutes?: number; reason?: string } = {}) => {
      if (!user || !activeEvent) return;
      try {
        const start = new Date(activeEvent.started_at).getTime();
        let elapsedMin = Math.max(0, (Date.now() - start) / 60000);
        if (opts.maxMinutes) elapsedMin = Math.min(elapsedMin, opts.maxMinutes);
        const endTime = new Date(start + elapsedMin * 60000);
        const durationMinutes = Math.round(elapsedMin);
        const waterUsed = estimateWaterLiters(elapsedMin);

        const patch = {
          ended_at: endTime.toISOString(),
          duration_minutes: durationMinutes,
          water_used_liters: waterUsed,
          soil_moisture_after: latestReading?.soil_moisture ?? null,
          status: "completed",
        };
        const { error } = await supabase
          .from("irrigation_events")
          .update(patch)
          .eq("id", activeEvent.id)
          .eq("status", "running"); // never overwrite an already-closed event
        if (error) throw error;

        queryClient.setQueryData<IrrigationEvent[]>(queryKeys.events(user.id), (prev = []) =>
          prev.map((e) => (e.id === activeEvent.id ? { ...e, ...patch } : e)),
        );

        await logDecision(
          "irrigation_stopped",
          `Irrigation stopped after ${durationMinutes} min${opts.reason ? `: ${opts.reason}` : ""}`,
          { duration: durationMinutes, water_used: waterUsed, soil_moisture_after: latestReading?.soil_moisture ?? null },
        );

        if (!opts.silent) {
          toast({
            title: "Irrigation stopped",
            description: `Ran for ${durationMinutes} min, about ${Math.round(waterUsed)} L used (estimated).`,
          });
        }
      } catch (error) {
        console.error("Error stopping irrigation:", error);
        toast({ title: "Could not stop irrigation", description: "Please try again.", variant: "destructive" });
      }
    },
    [user, activeEvent, latestReading, queryClient, toast, logDecision],
  );

  const updateSettings = useCallback(
    async (newSettings: Partial<Omit<IrrigationSettings, "id">>, opts: { silent?: boolean } = {}) => {
      if (!user) return false;
      try {
        // Upsert so users whose settings row is missing still get one (user_id is unique).
        const { data, error } = await supabase
          .from("irrigation_settings")
          .upsert({ user_id: user.id, ...newSettings }, { onConflict: "user_id" })
          .select()
          .single();
        if (error) throw error;
        queryClient.setQueryData(queryKeys.settings(user.id), data as IrrigationSettings);
        await logDecision("settings_changed", `Settings updated: ${Object.keys(newSettings).join(", ")}`, newSettings as Json);
        if (!opts.silent) toast({ title: "Settings saved", description: "Your irrigation settings have been updated." });
        return true;
      } catch (error) {
        console.error("Error updating settings:", error);
        toast({ title: "Could not save settings", description: "Please try again.", variant: "destructive" });
        return false;
      }
    },
    [user, queryClient, toast, logDecision],
  );

  const addSensorReadings = useCallback(
    async (rows: Omit<SensorReading, "id" | "recorded_at">[] | (Omit<SensorReading, "id">)[]) => {
      if (!user || rows.length === 0) return;
      const { data, error } = await supabase
        .from("sensor_readings")
        .insert(rows.map((r) => ({ user_id: user.id, ...r })))
        .select(READING_COLUMNS);
      if (error) throw error;
      queryClient.setQueryData<SensorReading[]>(queryKeys.readings(user.id), (prev = []) => {
        const ids = new Set(prev.map((r) => r.id));
        const merged = [...((data ?? []) as SensorReading[]).filter((r) => !ids.has(r.id)), ...prev];
        return merged.sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
      });
    },
    [user, queryClient],
  );

  const addSensorReading = useCallback(
    (soilMoisture: number, waterTankLevel: number, temperature?: number, humidity?: number) =>
      addSensorReadings([
        { soil_moisture: soilMoisture, water_tank_level: waterTankLevel, temperature: temperature ?? null, humidity: humidity ?? null },
      ]),
    [addSensorReadings],
  );

  return {
    latestReading,
    readings,
    events,
    settings,
    loading: readingsQuery.isLoading || eventsQuery.isLoading || settingsQuery.isLoading,
    error: readingsQuery.error || eventsQuery.error || settingsQuery.error,
    activeEvent,
    isIrrigating: !!activeEvent,
    startIrrigation,
    stopIrrigation,
    updateSettings,
    addSensorReading,
    addSensorReadings,
    logDecision,
  };
};
