import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { formatDistanceToNow } from "date-fns";
import { AlertTriangle, Cpu, Droplets, Info, Layers, Loader2, RefreshCw, Sprout, Thermometer, CloudRain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState, ErrorState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { useAuth } from "@/hooks/useAuth";
import { useWeather } from "@/hooks/useWeather";
import { useToast } from "@/hooks/use-toast";
import { getCropModelInfo, predictCrop, type CropPrediction } from "@/lib/api";
import { saveLastCrop } from "@/lib/cropHistory";
import { cn } from "@/lib/utils";

const SOIL_HINTS: Record<string, string> = {
  Clayey: "Heavy, holds water",
  Loamy: "Balanced, fertile",
  Sandy: "Light, drains fast",
  Silty: "Smooth, moisture-retentive",
};

const schema = z.object({
  temperature: z.coerce.number({ invalid_type_error: "Enter a number" }).min(-10, "Min −10 °C").max(55, "Max 55 °C"),
  humidity: z.coerce.number({ invalid_type_error: "Enter a number" }).min(0, "Min 0%").max(100, "Max 100%"),
  rainfall: z.coerce.number({ invalid_type_error: "Enter a number" }).min(0, "Min 0 mm").max(5000, "Max 5000 mm"),
  soil_type: z.string().min(1, "Select a soil type"),
});

type FormValues = { temperature: string; humidity: string; rainfall: string; soil_type: string };
type Field = keyof FormValues;
type Source = "live" | "manual";

const CropRecommendation = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const weather = useWeather();
  const modelInfo = useQuery({ queryKey: ["crop-model-info"], queryFn: ({ signal }) => getCropModelInfo(signal), staleTime: Infinity });

  const [values, setValues] = useState<FormValues>({ temperature: "", humidity: "", rainfall: "", soil_type: "" });
  const [sources, setSources] = useState<Record<"temperature" | "humidity", Source>>({ temperature: "manual", humidity: "manual" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [prefilled, setPrefilled] = useState(false);

  const applyLiveWeather = () => {
    if (!weather.data) return;
    setValues((v) => ({
      ...v,
      temperature: String(Math.round(weather.data.current.temperature * 10) / 10),
      humidity: String(weather.data.current.humidity),
    }));
    setSources({ temperature: "live", humidity: "live" });
    setErrors((e) => ({ ...e, temperature: undefined, humidity: undefined }));
  };

  // Pre-fill once from live weather so the form is useful immediately.
  useEffect(() => {
    if (weather.data && !prefilled) {
      setPrefilled(true);
      applyLiveWeather();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather.data, prefilled]);

  const setField = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    if (field === "temperature" || field === "humidity") setSources((s) => ({ ...s, [field]: "manual" }));
  };

  const mutation = useMutation({
    mutationFn: predictCrop,
    onSuccess: (result) => {
      if (user) saveLastCrop(user.id, { crop: result.recommended_crop, confidence: result.confidence, at: new Date().toISOString() });
    },
    onError: (err) => toast({ title: "Prediction failed", description: (err as Error).message, variant: "destructive" }),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as Field] ??= issue.message;
      setErrors(next);
      return;
    }
    mutation.mutate(parsed.data as { temperature: number; humidity: number; rainfall: number; soil_type: string });
  };

  const soilTypes = modelInfo.data?.soil_types ?? ["Clayey", "Loamy", "Sandy", "Silty"];
  const ranges = modelInfo.data?.feature_ranges;

  const numberField = (field: "temperature" | "humidity" | "rainfall", label: string, unit: string, Icon: typeof Thermometer, help?: string) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={field} className="flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" /> {label}
        </Label>
        {field !== "rainfall" && values[field] !== "" && <SourceBadge source={sources[field]} />}
      </div>
      <div className="relative">
        <Input
          id={field}
          inputMode="decimal"
          value={values[field]}
          onChange={(e) => setField(field, e.target.value)}
          aria-invalid={!!errors[field]}
          aria-describedby={`${field}-help`}
          className={cn("pr-12 tabular", errors[field] && "border-destructive focus-visible:ring-destructive")}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{unit}</span>
      </div>
      <p id={`${field}-help`} className={cn("text-xs", errors[field] ? "text-destructive" : "text-muted-foreground")}>
        {errors[field] ?? help ?? (ranges?.[field] ? `Training data range: ${ranges[field][0]}–${ranges[field][1]} ${unit}` : " ")}
      </p>
    </div>
  );

  const result: CropPrediction | undefined = mutation.data;

  return (
    <>
      <PageHeader
        title="Crop advisor"
        description="Random Forest recommendation from your climate and soil type"
      />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <SectionCard title="Field conditions" icon={Layers} className="lg:col-span-2">
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              {numberField("temperature", "Temperature", "°C", Thermometer)}
              {numberField("humidity", "Humidity", "%", Droplets)}
            </div>
            {numberField(
              "rainfall",
              "Rainfall",
              "mm",
              CloudRain,
              ranges?.rainfall ? `Seasonal rainfall. Training range ${ranges.rainfall[0]}–${ranges.rainfall[1]} mm` : "Seasonal rainfall for the growing period",
            )}
            <div className="space-y-1.5">
              <Label htmlFor="soil_type" className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" /> Soil type
              </Label>
              <Select value={values.soil_type} onValueChange={(v) => setField("soil_type", v)}>
                <SelectTrigger id="soil_type" aria-invalid={!!errors.soil_type} className={cn(errors.soil_type && "border-destructive")}>
                  <SelectValue placeholder="Select soil type" />
                </SelectTrigger>
                <SelectContent>
                  {soilTypes.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s} <span className="text-muted-foreground">· {SOIL_HINTS[s] ?? ""}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.soil_type && <p className="text-xs text-destructive">{errors.soil_type}</p>}
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={applyLiveWeather}
                disabled={!weather.data}
                className="gap-1.5"
                title={weather.data ? `Use live weather for ${weather.data.location.name}` : "Live weather unavailable"}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Use live weather
              </Button>
              <Button type="submit" className="flex-1" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mutation.isPending ? "Predicting…" : "Get recommendation"}
              </Button>
            </div>
          </form>
        </SectionCard>

        <div className="space-y-4 sm:space-y-6 lg:col-span-3">
          <SectionCard
            title="Recommendation"
            icon={Sprout}
            iconClassName="bg-leaf/10 text-leaf"
            action={result && <SourceBadge source="model" />}
          >
            {mutation.isPending ? (
              <div className="space-y-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-32" />
              </div>
            ) : mutation.isError ? (
              <ErrorState title="Could not get a recommendation" error={mutation.error} onRetry={() => mutation.reset()} />
            ) : !result ? (
              <EmptyState
                icon={Sprout}
                title="No recommendation yet"
                description="Fill in the field conditions and press Get recommendation. Temperature and humidity are pre-filled from live weather."
              />
            ) : (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-leaf/10 text-leaf">
                    <Sprout className="h-8 w-8" />
                  </span>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Best match</p>
                    <p className="font-display text-3xl font-bold">{result.recommended_crop}</p>
                    <p className="text-sm text-muted-foreground">
                      Model probability {Math.round(result.confidence * 100)}%
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Class probabilities</p>
                  <ul className="space-y-2">
                    {result.top_predictions.map((p, i) => (
                      <li key={p.crop} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3 text-sm">
                        <span className={cn("truncate", i === 0 && "font-semibold")}>{p.crop}</span>
                        <span className="h-2 overflow-hidden rounded-full bg-muted">
                          <span
                            className={cn("block h-full rounded-full transition-[width] duration-700", i === 0 ? "bg-leaf" : "bg-muted-foreground/40")}
                            style={{ width: `${Math.max(2, p.probability * 100)}%` }}
                          />
                        </span>
                        <span className="text-right tabular text-muted-foreground">{Math.round(p.probability * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Temperature", `${result.inputs.temperature} °C`],
                    ["Humidity", `${result.inputs.humidity}%`],
                    ["Rainfall", `${result.inputs.rainfall} mm`],
                    ["Soil", result.inputs.soil_type],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-muted/60 px-3 py-2">
                      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</dt>
                      <dd className="text-sm font-semibold tabular">{v}</dd>
                    </div>
                  ))}
                </dl>

                {result.warnings.length > 0 && (
                  <ul className="space-y-1.5 rounded-lg border border-sun/30 bg-sun/[0.06] p-3">
                    {result.warnings.map((w) => (
                      <li key={w} className="flex gap-2 text-xs text-foreground/80">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sun" /> {w}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </SectionCard>

          <SectionCard title="About the model" icon={Cpu} iconClassName="bg-muted text-muted-foreground">
            {modelInfo.isLoading ? (
              <Skeleton className="h-16" />
            ) : modelInfo.error ? (
              <ErrorState title="Model information unavailable" error={modelInfo.error} onRetry={() => modelInfo.refetch()} />
            ) : modelInfo.data ? (
              <div className="space-y-3 text-sm">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">Algorithm</dt>
                    <dd className="font-medium">Random Forest</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Training samples</dt>
                    <dd className="font-medium tabular">{modelInfo.data.training_samples ?? "unknown"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Crops</dt>
                    <dd className="font-medium">{modelInfo.data.classes.join(", ")}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Trained</dt>
                    <dd className="font-medium">
                      {modelInfo.data.trained_at ? formatDistanceToNow(new Date(modelInfo.data.trained_at), { addSuffix: true }) : "unknown"}
                    </dd>
                  </div>
                </dl>
                <p className="flex gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {modelInfo.data.limited_training_data
                    ? "The training dataset is very small, so no accuracy figure is reported. Add labelled rows to data/crop_data.csv and rerun ml/train_model.py to improve reliability."
                    : modelInfo.data.metrics?.evaluated
                      ? `Cross-validated accuracy ${Math.round((modelInfo.data.metrics.cv_accuracy_mean ?? 0) * 100)}%.`
                      : "Model evaluation metrics are not available."}
                </p>
              </div>
            ) : null}
          </SectionCard>
        </div>
      </div>
    </>
  );
};

export default CropRecommendation;
