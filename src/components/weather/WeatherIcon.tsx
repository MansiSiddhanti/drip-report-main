import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/** Maps OpenWeatherMap condition + icon code to a consistent icon and colour. */
export function weatherVisual(condition: string, icon?: string | null) {
  const night = icon?.endsWith("n");
  switch (condition) {
    case "Clear":
      return night ? { Icon: Moon, className: "text-muted-foreground" } : { Icon: Sun, className: "text-sun" };
    case "Clouds":
      if (icon?.startsWith("02")) return night ? { Icon: CloudMoon, className: "text-muted-foreground" } : { Icon: CloudSun, className: "text-sun" };
      return { Icon: Cloud, className: "text-muted-foreground" };
    case "Rain":
      return { Icon: CloudRain, className: "text-water" };
    case "Drizzle":
      return { Icon: CloudDrizzle, className: "text-water" };
    case "Thunderstorm":
      return { Icon: CloudLightning, className: "text-sun" };
    case "Snow":
      return { Icon: CloudSnow, className: "text-water" };
    default:
      return { Icon: CloudFog, className: "text-muted-foreground" };
  }
}

export const WeatherIcon = ({ condition, icon, className }: { condition: string; icon?: string | null; className?: string }) => {
  const { Icon, className: tone } = weatherVisual(condition, icon);
  return <Icon className={cn(tone, className)} aria-label={condition} />;
};
