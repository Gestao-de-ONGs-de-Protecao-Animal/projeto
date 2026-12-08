import { PawPrint } from "lucide-react";
import { Link } from "react-router";
import { cn } from "@/utils/cn";

export function Logo({ orgName, subtitle, to = "/", className }: {
  orgName: string;
  subtitle?: string;
  to?: string;
  className?: string;
}) {
  return (
    <Link to={to} className={cn("flex min-w-0 items-center gap-3", className)} aria-label={`${orgName} — início`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-[1.3rem] bg-primary text-primary-foreground shadow-clay">
        <PawPrint className="size-[22px]" aria-hidden />
      </span>
      <span className="min-w-0 leading-none">
        <strong className="block truncate font-display text-lg sm:text-xl">{orgName}</strong>
        {subtitle && (
          <small className="mt-1 block truncate text-[11px] font-bold uppercase tracking-[0.18em] text-foreground/55">
            {subtitle}
          </small>
        )}
      </span>
    </Link>
  );
}
