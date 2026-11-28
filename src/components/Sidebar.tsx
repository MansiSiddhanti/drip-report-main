import { NavLink } from "react-router-dom";
import { BarChart3, CloudSun, Droplets, LayoutDashboard, Settings, Sprout } from "lucide-react";
import { cn } from "@/lib/utils";
import { SENSOR_MODE } from "@/lib/farm";

export const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/irrigation", label: "Irrigation Control", icon: Droplets },
  { to: "/weather", label: "Weather Forecast", icon: CloudSun },
  { to: "/crop-recommendation", label: "Crop Advisor", icon: Sprout },
  { to: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export const BrandMark = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center gap-2.5", className)}>
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
      <Sprout className="h-5 w-5" aria-hidden />
    </span>
    <div className="leading-tight">
      <p className="font-display text-[15px] font-bold text-white">FarmBuddy</p>
      <p className="text-[11px] text-sidebar-foreground/80">Smart irrigation</p>
    </div>
  </div>
);

export const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => (
  <div className="flex h-full flex-col bg-sidebar px-3 py-5 text-sidebar-foreground">
    <BrandMark className="px-2" />
    <nav className="mt-8 flex-1 space-y-1" aria-label="Main">
      {NAV_ITEMS.map(({ to, label, icon: Icon, ...rest }) => (
        <NavLink
          key={to}
          to={to}
          end={"end" in rest ? rest.end : false}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
              <Icon className={cn("h-[18px] w-[18px]", isActive && "text-sidebar-primary")} aria-hidden />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
    <div className="mx-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-3 text-xs">
      <p className="font-medium text-sidebar-accent-foreground">
        {SENSOR_MODE === "hardware" ? "Field sensors connected" : "Simulation mode"}
      </p>
      <p className="mt-1 leading-relaxed text-sidebar-foreground/80">
        {SENSOR_MODE === "hardware"
          ? "Soil readings come from field hardware."
          : "Soil and tank readings are simulated. Weather is live."}
      </p>
    </div>
  </div>
);

/** Fixed desktop sidebar. */
export const Sidebar = () => (
  <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border lg:block">
    <SidebarNav />
  </aside>
);
