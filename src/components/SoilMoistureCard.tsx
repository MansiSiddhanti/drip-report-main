import { formatDistanceToNow } from "date-fns";
import { Sprout } from "lucide-react";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/States";
import { SourceBadge } from "@/components/common/SourceBadge";
import { MOISTURE_BAND_META, SENSOR_MODE, moistureBand } from "@/lib/farm";

interface SoilMoistureGaugeProps {
  percentage: number;
  threshold: number;
  size?: number;
}

export const SoilMoistureGauge = ({ percentage, threshold, size = 148 }: SoilMoistureGaugeProps) => {
  const band = MOISTURE_BAND_META[moistureBand(percentage, threshold)];
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, percentage));
  // Threshold marker position on the ring
  const angle = (threshold / 100) * 2 * Math.PI - Math.PI / 2;
  const mx = size / 2 + r * Math.cos(angle);
  const my = size / 2 + r * Math.sin(angle);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={band.stroke}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <svg width={size} height={size} className="absolute inset-0" aria-hidden>
        <circle cx={mx} cy={my} r={4} fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth={2} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-bold tabular text-foreground">{Math.round(pct)}%</span>
        <span className={`text-xs font-medium ${band.className}`}>{band.label}</span>
      </div>
    </div>
  );
};

interface SoilMoistureCardProps {
  percentage: number | null;
  threshold: number;
  isIrrigationOn: boolean;
  recordedAt?: string | null;
}

export const SoilMoistureCard = ({ percentage, threshold, isIrrigationOn, recordedAt }: SoilMoistureCardProps) => (
  <SectionCard
    title="Soil moisture"
    icon={Sprout}
    action={<SourceBadge source={SENSOR_MODE === "hardware" ? "sensor" : "simulated"} />}
    bodyClassName="flex flex-col items-center justify-center gap-3"
  >
    {percentage === null ? (
      <EmptyState title="No readings yet" description="Use the sensor simulator on the dashboard to record a reading." />
    ) : (
      <>
        <SoilMoistureGauge percentage={percentage} threshold={threshold} />
        <div className="text-center text-xs text-muted-foreground">
          <p>
            Threshold <span className="font-medium text-foreground">{threshold}%</span>
            <span className="mx-1.5">·</span>
            Irrigation <span className="font-medium text-foreground">{isIrrigationOn ? "running" : "off"}</span>
          </p>
          {recordedAt && <p className="mt-0.5">Updated {formatDistanceToNow(new Date(recordedAt), { addSuffix: true })}</p>}
        </div>
      </>
    )}
  </SectionCard>
);
