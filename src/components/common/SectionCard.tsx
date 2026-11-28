import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  title?: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  iconClassName?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** Standard content card used across all pages. */
export const SectionCard = ({
  title,
  description,
  icon: Icon,
  iconClassName,
  action,
  children,
  className,
  bodyClassName,
}: SectionCardProps) => (
  <section className={cn("surface flex min-w-0 flex-col animate-fade-up", className)}>
    {(title || action) && (
      <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          {Icon && (
            <span
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary",
                iconClassName,
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold leading-tight text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
    )}
    <div className={cn("flex-1 px-5 pb-5 pt-4 sm:px-6", bodyClassName)}>{children}</div>
  </section>
);
