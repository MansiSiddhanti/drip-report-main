/**
 * Client for the FarmBuddy FastAPI backend (weather, ML, decision engine).
 * Configure the URL with VITE_API_URL; defaults to the local uvicorn port.
 */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const TIMEOUT_MS = 12_000;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function describeDetail(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { loc?: unknown[]; msg?: string };
    const field = Array.isArray(first.loc) ? String(first.loc[first.loc.length - 1]) : "";
    return field ? `${field}: ${first.msg}` : first.msg ?? null;
  }
  return null;
}

async function request<T>(path: string, init?: RequestInit & { signal?: AbortSignal }): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  init?.signal?.addEventListener("abort", onAbort);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        message = describeDetail((await res.json())?.detail) ?? message;
      } catch {
        /* non-JSON error body */
      }
      throw new ApiError(message, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === "AbortError" && !init?.signal?.aborted) {
      throw new ApiError("The FarmBuddy server took too long to respond.", 0);
    }
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError("Cannot reach the FarmBuddy server. Is the backend running?", 0);
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener("abort", onAbort);
  }
}

/* ---------------------------------- Types --------------------------------- */

export interface CurrentWeather {
  temperature: number;
  feels_like: number | null;
  humidity: number;
  pressure: number | null;
  rainfall: number;
  clouds: number;
  wind_speed: number;
  condition: string;
  description: string;
  icon: string | null;
  observed_at: number;
}

export interface ForecastSlot {
  time: string;
  timestamp: number;
  temp: number;
  humidity: number;
  rain: number;
  pop: number;
  clouds: number;
  wind_speed: number;
  condition: string;
  icon: string | null;
}

export interface DailyForecast {
  date: string;
  temp_min: number;
  temp_max: number;
  humidity: number;
  rain_mm: number;
  pop: number;
  condition: string;
  slots: number;
}

export interface WeatherBundle {
  location: { name: string; lat: number; lon: number; timezone_offset: number };
  current: CurrentWeather;
  forecast: ForecastSlot[];
  daily: DailyForecast[];
  rain_outlook: { hours: number; rain_mm: number; max_pop: number; rain_expected: boolean };
  alerts: string[];
  last_updated: number;
  source: string;
  cached?: boolean;
  stale?: boolean;
}

export interface CropModelInfo {
  model: string;
  features: string[];
  classes: string[];
  soil_types: string[];
  training_samples: number | null;
  feature_ranges: Record<string, [number, number]> | null;
  metrics: { evaluated: boolean; holdout_accuracy?: number; cv_accuracy_mean?: number } | null;
  trained_at: string | null;
  limited_training_data: boolean;
}

export interface CropPrediction {
  recommended_crop: string;
  confidence: number;
  top_predictions: { crop: string; probability: number }[];
  inputs: { temperature: number; humidity: number; rainfall: number; soil_type: string };
  warnings: string[];
  model: CropModelInfo;
}

export interface DecisionFactor {
  name: string;
  value: number;
  unit: string;
  impact: "increase" | "decrease" | "neutral";
  note: string;
}

export interface IrrigationDecision {
  irrigation: "ON" | "OFF";
  reason: string;
  urgency: "high" | "medium" | "low" | "none";
  recommended_duration_min: number;
  factors: DecisionFactor[];
  engine: string;
}

export interface IrrigationDecisionInput {
  soil_moisture: number;
  temperature?: number | null;
  humidity?: number | null;
  rain_forecast_mm?: number;
  rain_probability?: number | null;
  threshold?: number;
  skip_if_rain?: boolean;
  base_duration_min?: number;
}

/* -------------------------------- Endpoints ------------------------------- */

export function getWeather(city?: string | null, signal?: AbortSignal) {
  const qs = city ? `?city=${encodeURIComponent(city)}` : "";
  return request<WeatherBundle>(`/api/weather/${qs}`, { signal });
}

export function predictCrop(data: { temperature: number; humidity: number; rainfall: number; soil_type: string }) {
  return request<CropPrediction>("/api/crop/recommend", { method: "POST", body: JSON.stringify(data) });
}

export function getCropModelInfo(signal?: AbortSignal) {
  return request<CropModelInfo>("/api/crop/model-info", { signal });
}

export function getIrrigationDecision(data: IrrigationDecisionInput, signal?: AbortSignal) {
  return request<IrrigationDecision>("/api/irrigation/", { method: "POST", body: JSON.stringify(data), signal });
}
