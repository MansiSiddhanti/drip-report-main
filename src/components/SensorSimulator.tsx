import { useState } from "react";
import { FlaskConical, Loader2, Plus, Rows3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIrrigationData, type SensorReading } from "@/hooks/useIrrigationData";
import { useWeather } from "@/hooks/useWeather";
import { useToast } from "@/hooks/use-toast";
import { SENSOR_MODE } from "@/lib/farm";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const jitter = (spread: number) => (Math.random() - 0.5) * 2 * spread;

/**
 * In-app soil sensor simulator. Readings follow a simple physical model:
 * moisture rises while the pump runs and dries faster in hot, dry air.
 * Everything it writes is labelled "Simulated" in the UI.
 */
export const SensorSimulator = () => {
  const { latestReading, readings, isIrrigating, addSensorReadings } = useIrrigationData();
  const weather = useWeather();
  const { toast } = useToast();
  const [busy, setBusy] = useState<"one" | "day" | null>(null);

  if (SENSOR_MODE === "hardware") return null;

  // Backfill only into an empty day, so repeated clicks cannot stack overlapping history.
  const hasRecentHistory = readings.some((r) => Date.now() - new Date(r.recorded_at).getTime() < 24 * 3600_000);

  const airTemp = weather.data?.current.temperature ?? latestReading?.temperature ?? 28;
  const airHumidity = weather.data?.current.humidity ?? latestReading?.humidity ?? 50;

  const nextReading = (prev: Pick<SensorReading, "soil_moisture" | "water_tank_level"> | null, irrigating: boolean, hoursStep: number) => {
    const moisture = prev?.soil_moisture ?? 45;
    const tank = prev?.water_tank_level ?? 85;
    const evaporation = (0.6 + Math.max(0, airTemp - 25) * 0.08 + Math.max(0, 50 - airHumidity) * 0.02) * hoursStep;
    const gain = irrigating ? 8 + Math.random() * 4 : 0;
    return {
      soil_moisture: Math.round(clamp(moisture - evaporation + gain + jitter(1), 5, 95)),
      water_tank_level: Math.round(clamp(tank - (irrigating ? 3 : 0) + (tank < 20 ? 60 : 0), 0, 100)),
      temperature: Math.round((airTemp + jitter(0.8)) * 10) / 10,
      humidity: Math.round(clamp(airHumidity + jitter(3), 0, 100)),
    };
  };

  const addOne = async () => {
    setBusy("one");
    try {
      const r = nextReading(latestReading, isIrrigating, 1);
      await addSensorReadings([r]);
      toast({ title: "Simulated reading recorded", description: `Soil moisture ${r.soil_moisture}%` });
    } catch (e) {
      console.error(e);
      toast({ title: "Could not save reading", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const addDay = async () => {
    setBusy("day");
    try {
      // 24 hourly readings ending one hour ago, so the next live reading stays newest.
      const now = Date.now();
      let prev: { soil_moisture: number; water_tank_level: number } = { soil_moisture: 55 + Math.round(jitter(5)), water_tank_level: 90 };
      const rows = Array.from({ length: 24 }, (_, i) => {
        const r = nextReading(prev, false, 1);
        prev = r;
        return { ...r, recorded_at: new Date(now - (24 - i) * 3600_000).toISOString() };
      });
      await addSensorReadings(rows);
      toast({ title: "24 hours of simulated readings added", description: "History is now available for the charts." });
    } catch (e) {
      console.error(e);
      toast({ title: "Could not save readings", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" disabled={!!busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4 text-sun" />}
          Sensor simulator
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          No field hardware is connected. Simulated readings use live weather to model drying and react to the pump.
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={addOne}>
          <Plus className="mr-2 h-4 w-4" /> Record a reading now
        </DropdownMenuItem>
        <DropdownMenuItem onClick={addDay} disabled={hasRecentHistory}>
          <Rows3 className="mr-2 h-4 w-4" />
          <span>
            Backfill last 24 hours
            {hasRecentHistory && <span className="block text-[11px] text-muted-foreground">Already has readings for the last 24h</span>}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
