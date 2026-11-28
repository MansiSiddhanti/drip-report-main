import { useEffect, useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionCard } from "@/components/common/SectionCard";
import { useIrrigationData } from "@/hooks/useIrrigationData";
import { DEFAULT_DURATION, DEFAULT_THRESHOLD, DURATION_OPTIONS } from "@/lib/farm";


export const ControlSettingsCard = () => {
  const { settings, updateSettings, loading } = useIrrigationData();
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [duration, setDuration] = useState(String(DEFAULT_DURATION));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setThreshold(settings.soil_moisture_threshold ?? DEFAULT_THRESHOLD);
      setDuration(String(settings.irrigation_duration ?? DEFAULT_DURATION));
    }
  }, [settings]);

  const dirty =
    !!settings &&
    (threshold !== settings.soil_moisture_threshold || Number(duration) !== settings.irrigation_duration);

  const save = async () => {
    setSaving(true);
    await updateSettings({ soil_moisture_threshold: threshold, irrigation_duration: Number(duration) });
    setSaving(false);
  };

  const durationOptions = Array.from(new Set([...DURATION_OPTIONS, Number(duration)])).sort((a, b) => a - b);

  return (
    <SectionCard title="Control settings" icon={SlidersHorizontal}>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <Label htmlFor="threshold">Irrigate when moisture drops below</Label>
              <span className="text-sm font-semibold tabular text-primary">{threshold}%</span>
            </div>
            <Slider id="threshold" value={[threshold]} min={10} max={80} step={5} onValueChange={([v]) => setThreshold(v)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="duration">Run duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger id="duration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {durationOptions.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d} minutes
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={save} disabled={!dirty || saving} className="w-full">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {dirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      )}
    </SectionCard>
  );
};
