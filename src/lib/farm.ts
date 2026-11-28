import type { ForecastSlot } from "./api";

/**
 * Where soil-moisture / tank readings come from. No field hardware writes to the
 * database yet, so every reading is produced by the in-app sensor simulator.
 * Set VITE_SENSOR_MODE=hardware once a real device posts readings.
 */
export const SENSOR_MODE: "simulated" | "hardware" =
  import.meta.env.VITE_SENSOR_MODE === "hardware" ? "hardware" : "simulated";

/** Assumed pump flow rate used to estimate water use (no flow meter fitted). */
export const PUMP_FLOW_LPM = 10;

export const DEFAULT_THRESHOLD = 40;
export const DEFAULT_DURATION = 15;
export const DURATION_OPTIONS = [5, 10, 15, 20, 30, 45, 60];

export const FORECAST_WINDOWS = [
  { value: "24", label: "Next 24 hours" },
  { value: "48", label: "Next 48 hours" },
  { value: "72", label: "Next 72 hours" },
] as const;

/** Normalise stored forecast_duration (older versions stored days: 1/3/5/7). */
export function forecastWindowHours(stored: string | null | undefined): number {
  const n = Number(stored);
  if (!Number.isFinite(n) || n <= 0) return 24;
  const hours = n <= 7 ? n * 24 : n;
  return Math.min(72, Math.max(24, Math.round(hours / 24) * 24));
}

export function rainInWindow(forecast: ForecastSlot[], hours: number) {
  const slots = forecast.slice(0, Math.max(1, Math.ceil(hours / 3)));
  return {
    mm: Math.round(slots.reduce((s, f) => s + (f.rain || 0), 0) * 10) / 10,
    pop: slots.reduce((m, f) => Math.max(m, f.pop || 0), 0),
  };
}

export function estimateWaterLiters(minutes: number) {
  return Math.round(minutes * PUMP_FLOW_LPM * 100) / 100;
}

export type MoistureBand = "critical" | "low" | "optimal" | "wet";

export function moistureBand(value: number, threshold: number): MoistureBand {
  if (value < threshold - 10) return "critical";
  if (value < threshold) return "low";
  if (value >= Math.min(100, threshold + 25)) return "wet";
  return "optimal";
}

export const MOISTURE_BAND_META: Record<MoistureBand, { label: string; className: string; stroke: string }> = {
  critical: { label: "Critically dry", className: "text-destructive", stroke: "hsl(var(--destructive))" },
  low: { label: "Below threshold", className: "text-sun", stroke: "hsl(var(--sun))" },
  optimal: { label: "Optimal", className: "text-primary", stroke: "hsl(var(--primary))" },
  wet: { label: "Saturated", className: "text-water", stroke: "hsl(var(--water))" },
};

export const LOCATIONS = [
  { value: "Pune", label: "Pune, Maharashtra" },
  { value: "Mumbai", label: "Mumbai, Maharashtra" },
  { value: "Nashik", label: "Nashik, Maharashtra" },
  { value: "Nagpur", label: "Nagpur, Maharashtra" },
  { value: "Aurangabad", label: "Aurangabad, Maharashtra" },
];

/** Stored locations may be lower-case from older versions ("pune"). */
export function normaliseLocation(value: string | null | undefined) {
  if (!value) return "Pune";
  const match = LOCATIONS.find((l) => l.value.toLowerCase() === value.trim().toLowerCase());
  return match ? match.value : value.trim();
}
