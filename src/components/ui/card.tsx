import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-card border border-border bg-surface shadow-card", className)} {...props} />;
}

export function Badge({
  className,
  tone = "brand",
  ...props
}: ComponentProps<"span"> & { tone?: "brand" | "accent" | "success" | "warning" | "error" | "neutral" }) {
  const tones = {
    brand: "bg-brand-soft text-brand",
    accent: "bg-accent-soft text-accent",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    error: "bg-error-soft text-error",
    neutral: "bg-ink-soft text-muted",
  };
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-medium", tones[tone], className)}
      {...props}
    />
  );
}
