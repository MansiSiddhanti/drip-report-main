import { useState } from "react";
import { format } from "date-fns";
import { ListChecks, Loader2, Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState, ErrorState } from "@/components/common/States";
import { SoilMoistureCard } from "@/components/SoilMoistureCard";
import { WaterTankCard } from "@/components/WaterTankCard";
import { PumpStatusCard } from "@/components/PumpStatusCard";
import { DecisionCard } from "@/components/DecisionCard";
import { ControlSettingsCard } from "@/components/ControlSettingsCard";
import { MoistureTrendChart } from "@/components/MoistureTrendChart";
import { WaterUsageChart } from "@/components/WaterUsageChart";
import { AlertsCard } from "@/components/AlertsCard";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { DEFAULT_THRESHOLD } from "@/lib/farm";
import { cn } from "@/lib/utils";

const MODES = [
  { value: "automatic", label: "Auto" },
  { value: "semi-automatic", label: "Semi-auto" },
  { value: "manual", label: "Manual" },
];

const STATUS_STYLE: Record<string, string> = {
  running: "bg-primary/10 text-primary",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
};

const IrrigationControl = () => {
  const { latestReading, settings, events, activeEvent, isIrrigating, startIrrigation, stopIrrigation, updateSettings, error } =
    useIrrigationData();
  const [pending, setPending] = useState<"pump" | "mode" | null>(null);

  const mode = settings?.operating_mode ?? "automatic";
  const threshold = settings?.soil_moisture_threshold ?? DEFAULT_THRESHOLD;

  const togglePump = async () => {
    setPending("pump");
    if (isIrrigating) await stopIrrigation({ reason: "stopped by user" });
    else await startIrrigation("manual");
    setPending(null);
  };

  const changeMode = async (next: string) => {
    if (!next || next === mode) return;
    setPending("mode");
    await updateSettings({ operating_mode: next });
    setPending(null);
  };

  return (
    <>
      <PageHeader
        title="Irrigation control"
        description="Monitor field conditions and run the pump manually or automatically"
        actions={
          <>
            <ToggleGroup
              type="single"
              value={mode}
              onValueChange={changeMode}
              disabled={pending === "mode"}
              className="rounded-lg border bg-card p-0.5"
              aria-label="Operating mode"
            >
              {MODES.map((m) => (
                <ToggleGroupItem
                  key={m.value}
                  value={m.value}
                  className="h-8 rounded-md px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  {m.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button
              onClick={togglePump}
              disabled={pending === "pump"}
              variant={isIrrigating ? "destructive" : "default"}
              className="min-w-[10rem] gap-2"
            >
              {pending === "pump" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isIrrigating ? (
                <PowerOff className="h-4 w-4" />
              ) : (
                <Power className="h-4 w-4" />
              )}
              {isIrrigating ? "Stop irrigation" : "Start irrigation"}
            </Button>
          </>
        }
      />

      {error && <ErrorState className="mb-6" title="Could not load irrigation data" error={error} />}

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
        <SoilMoistureCard
          percentage={latestReading?.soil_moisture ?? null}
          threshold={threshold}
          isIrrigationOn={isIrrigating}
          recordedAt={latestReading?.recorded_at}
        />
        <WaterTankCard percentage={latestReading?.water_tank_level ?? null} />
        <PumpStatusCard activeEvent={activeEvent} plannedMinutes={settings?.irrigation_duration} />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-3">
        <DecisionCard className="xl:col-span-2" />
        <ControlSettingsCard />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-2">
        <MoistureTrendChart />
        <WaterUsageChart />
      </div>

      <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-3">
        <SectionCard title="Recent irrigation runs" icon={ListChecks} className="xl:col-span-2" bodyClassName="px-0 sm:px-0 pb-2">
          {events.length === 0 ? (
            <EmptyState title="No irrigation runs yet" description="Runs appear here when the pump is started manually or automatically." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5 sm:pl-6">Started</TableHead>
                    <TableHead>Trigger</TableHead>
                    <TableHead className="text-right">Duration</TableHead>
                    <TableHead className="text-right">Water</TableHead>
                    <TableHead className="text-right">Moisture</TableHead>
                    <TableHead className="pr-5 sm:pr-6">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.slice(0, 8).map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap pl-5 sm:pl-6">{format(new Date(e.started_at), "dd MMM, HH:mm")}</TableCell>
                      <TableCell className="capitalize">{e.trigger_type}</TableCell>
                      <TableCell className="text-right tabular">{e.duration_minutes != null ? `${e.duration_minutes} min` : "–"}</TableCell>
                      <TableCell className="text-right tabular">
                        {e.water_used_liters != null ? `${Math.round(Number(e.water_used_liters))} L` : "–"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular">
                        {e.soil_moisture_before ?? "–"}% → {e.soil_moisture_after ?? "–"}%
                      </TableCell>
                      <TableCell className="pr-5 sm:pr-6">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", STATUS_STYLE[e.status] ?? STATUS_STYLE.completed)}>
                          {e.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </SectionCard>
        <AlertsCard />
      </div>
    </>
  );
};

export default IrrigationControl;
