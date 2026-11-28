import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Bell, CloudSun, Droplets, Loader2, Settings2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";

import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useIrrigationData, type IrrigationSettings } from "@/hooks/useIrrigationData";
import { DEFAULT_DURATION, DEFAULT_THRESHOLD, DURATION_OPTIONS, FORECAST_WINDOWS, LOCATIONS, forecastWindowHours, normaliseLocation } from "@/lib/farm";
import { cn } from "@/lib/utils";

const CROPS = ["Wheat", "Rice", "Cotton", "Sugarcane", "Soybean", "Maize", "Millet", "Vegetables"];

const MODES = [
  { value: "automatic", title: "Automatic", body: "FarmBuddy starts and stops the pump from the decision engine while the app is open." },
  { value: "semi-automatic", title: "Semi-automatic", body: "FarmBuddy recommends; you confirm each run." },
  { value: "manual", title: "Manual", body: "You control the pump. Recommendations are shown as advice only." },
];

const SaveButton = ({ dirty, saving, onClick }: { dirty: boolean; saving: boolean; onClick: () => void }) => (
  <Button onClick={onClick} disabled={!dirty || saving} className="w-full sm:w-auto">
    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
    {dirty ? "Save changes" : "Saved"}
  </Button>
);

const Row = ({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
    <div className="sm:w-56">{children}</div>
  </div>
);

/** Same reference while the value is deep-equal, so in-progress edits are not reset on re-render. */
function useStable<T>(value: T): T {
  const key = JSON.stringify(value);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => value, [key]);
}

function useSection<T extends object>(source: T | null) {
  const [values, setValues] = useState<T | null>(source);
  const [saving, setSaving] = useState(false);
  useEffect(() => setValues(source), [source]);
  const dirty = !!source && !!values && JSON.stringify(source) !== JSON.stringify(values);
  const set = <K extends keyof T>(k: K, v: T[K]) => setValues((prev) => (prev ? { ...prev, [k]: v } : prev));
  return { values, set, dirty, saving, setSaving };
}

const Settings = () => {
  const { user } = useAuth();
  const { profile, updateProfile, loading: profileLoading } = useProfile();
  const { settings, updateSettings, loading } = useIrrigationData();

  const s = settings;
  const profileSrc = profile || user ? { full_name: profile?.full_name ?? "", location: normaliseLocation(profile?.location) } : null;
  const irrigationSrc = s
    ? {
        soil_moisture_threshold: s.soil_moisture_threshold ?? DEFAULT_THRESHOLD,
        irrigation_duration: s.irrigation_duration ?? DEFAULT_DURATION,
        crop_type: s.crop_type ?? "vegetables",
      }
    : null;
  const weatherSrc = s ? { skip_if_rain: s.skip_if_rain ?? true, forecast_duration: String(forecastWindowHours(s.forecast_duration)) } : null;
  const notifySrc = s ? { app_alerts: s.app_alerts ?? true } : null;

  const profileSec = useSection(useStable(profileSrc));
  const modeSec = useSection(useStable(s ? { operating_mode: s.operating_mode ?? "automatic" } : null));
  const irrigationSec = useSection(useStable(irrigationSrc));
  const weatherSec = useSection(useStable(weatherSrc));
  const notifySec = useSection(useStable(notifySrc));

  const saveSettings = async (
    sec: { values: Partial<IrrigationSettings> | null; setSaving: (b: boolean) => void },
  ) => {
    if (!sec.values) return;
    sec.setSaving(true);
    await updateSettings(sec.values);
    sec.setSaving(false);
  };

  if (loading || profileLoading) {
    return (
      <>
        <PageHeader title="Settings" />
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </>
    );
  }

  const durations = Array.from(new Set([...DURATION_OPTIONS, irrigationSec.values?.irrigation_duration ?? DEFAULT_DURATION])).sort((a, b) => a - b);
  const crops = Array.from(new Set([...CROPS.map((c) => c.toLowerCase()), (irrigationSec.values?.crop_type ?? "").toLowerCase()].filter(Boolean)));

  return (
    <>
      <PageHeader title="Settings" description="Farm profile, automation and irrigation preferences" />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="space-y-4 sm:space-y-6">
          <SectionCard title="Farm profile" icon={User}>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  value={profileSec.values?.full_name ?? ""}
                  maxLength={100}
                  onChange={(e) => profileSec.set("full_name", e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={user?.email ?? ""} disabled />
                <p className="text-xs text-muted-foreground">Your sign-in email cannot be changed here.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Farm location</Label>
                <Select value={profileSec.values?.location ?? "Pune"} onValueChange={(v) => profileSec.set("location", v)}>
                  <SelectTrigger id="location">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map((l) => (
                      <SelectItem key={l.value} value={l.value}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Used for live weather and rain forecasts.</p>
              </div>
              <SaveButton
                dirty={profileSec.dirty}
                saving={profileSec.saving}
                onClick={async () => {
                  if (!profileSec.values) return;
                  profileSec.setSaving(true);
                  await updateProfile({ full_name: profileSec.values.full_name.trim() || null, location: profileSec.values.location });
                  profileSec.setSaving(false);
                }}
              />
            </div>
          </SectionCard>

          <SectionCard title="Operating mode" icon={Settings2}>
            <div className="space-y-2" role="radiogroup" aria-label="Operating mode">
              {MODES.map((m) => {
                const active = modeSec.values?.operating_mode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => modeSec.set("operating_mode", m.value)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "border-primary bg-primary/[0.06]" : "hover:bg-muted/60",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
                        active ? "border-primary" : "border-muted-foreground/40",
                      )}
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-primary" />}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{m.title}</span>
                      <span className="block text-xs text-muted-foreground">{m.body}</span>
                    </span>
                  </button>
                );
              })}
              <div className="pt-2">
                <SaveButton dirty={modeSec.dirty} saving={modeSec.saving} onClick={() => saveSettings(modeSec)} />
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <SectionCard title="Irrigation" icon={Droplets} iconClassName="bg-water/10 text-water">
            <div className="space-y-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <Label htmlFor="threshold">Soil moisture threshold</Label>
                  <span className="text-sm font-semibold tabular text-primary">{irrigationSec.values?.soil_moisture_threshold}%</span>
                </div>
                <Slider
                  id="threshold"
                  value={[irrigationSec.values?.soil_moisture_threshold ?? DEFAULT_THRESHOLD]}
                  min={10}
                  max={80}
                  step={5}
                  onValueChange={([v]) => irrigationSec.set("soil_moisture_threshold", v)}
                />
                <p className="mt-2 text-xs text-muted-foreground">Irrigation is recommended when moisture drops below this value.</p>
              </div>
              <Row label="Run duration" htmlFor="duration" hint="Base cycle length; scaled by how dry the soil is">
                <Select
                  value={String(irrigationSec.values?.irrigation_duration ?? DEFAULT_DURATION)}
                  onValueChange={(v) => irrigationSec.set("irrigation_duration", Number(v))}
                >
                  <SelectTrigger id="duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {durations.map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {d} minutes
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Current crop" htmlFor="crop">
                <Select value={(irrigationSec.values?.crop_type ?? "").toLowerCase()} onValueChange={(v) => irrigationSec.set("crop_type", v)}>
                  <SelectTrigger id="crop" className="capitalize">
                    <SelectValue placeholder="Select crop" />
                  </SelectTrigger>
                  <SelectContent>
                    {crops.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <SaveButton dirty={irrigationSec.dirty} saving={irrigationSec.saving} onClick={() => saveSettings(irrigationSec)} />
            </div>
          </SectionCard>

          <SectionCard title="Weather & forecast" icon={CloudSun} iconClassName="bg-sun/10 text-sun">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="skip-rain">Skip irrigation when rain is expected</Label>
                  <p className="text-xs text-muted-foreground">Critically dry soil still gets a short cycle.</p>
                </div>
                <Switch
                  id="skip-rain"
                  checked={weatherSec.values?.skip_if_rain ?? true}
                  onCheckedChange={(v) => weatherSec.set("skip_if_rain", v)}
                />
              </div>
              <Row label="Rain look-ahead window" htmlFor="window">
                <Select value={weatherSec.values?.forecast_duration ?? "24"} onValueChange={(v) => weatherSec.set("forecast_duration", v)}>
                  <SelectTrigger id="window">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORECAST_WINDOWS.map((w) => (
                      <SelectItem key={w.value} value={w.value}>
                        {w.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Weather provider">
                <Input value="OpenWeatherMap" disabled />
              </Row>
              <SaveButton dirty={weatherSec.dirty} saving={weatherSec.saving} onClick={() => saveSettings(weatherSec)} />
            </div>
          </SectionCard>

          <SectionCard title="Notifications" icon={Bell}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="app-alerts">In-app alerts</Label>
                  <p className="text-xs text-muted-foreground">Dry-soil warnings and rain-skip notices in the alerts bell.</p>
                </div>
                <Switch id="app-alerts" checked={notifySec.values?.app_alerts ?? true} onCheckedChange={(v) => notifySec.set("app_alerts", v)} />
              </div>
              {[
                ["SMS alerts", s?.sms_alerts],
                ["Email alerts", s?.email_alerts],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-center justify-between gap-4 opacity-60">
                  <div>
                    <Label>{label as string}</Label>
                    <p className="text-xs text-muted-foreground">Not available yet: needs an SMS/email gateway.</p>
                  </div>
                  <Switch checked={!!value} disabled aria-label={`${label} (not available)`} />
                </div>
              ))}
              <SaveButton dirty={notifySec.dirty} saving={notifySec.saving} onClick={() => saveSettings(notifySec)} />
            </div>
          </SectionCard>
        </div>
      </div>
    </>
  );
};

export default Settings;
