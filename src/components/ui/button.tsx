import { Link } from "@/i18n/navigation";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-semibold transition-[background-color,color,box-shadow,transform] duration-150 select-none disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";

const variants: Record<Variant, string> = {
  primary: "bg-sunset-deep text-surface shadow-brand hover:-translate-y-px hover:brightness-110",
  secondary: "bg-surface text-ink border border-border shadow-card hover:border-sunset-2/30 hover:bg-brand-softer",
  ghost: "text-ink hover:bg-brand-softer",
  danger: "bg-error text-surface hover:opacity-90",
  accent: "bg-sunset text-surface shadow-brand hover:brightness-110",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-9 w-9",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  /** Credit cost shown on the button, e.g. "2 credits". */
  cost?: number;
  icon?: ReactNode;
};

export function Button({ variant, size, loading, cost, icon, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button className={buttonClass(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
      {cost !== undefined && (
        <span
          className={cn(
            "rounded-pill px-2 py-0.5 text-xs font-medium",
            variant === "secondary" || variant === "ghost" ? "bg-ink-soft text-muted" : "bg-surface/20 text-surface",
          )}
        >
          {cost} credits
        </span>
      )}
    </button>
  );
}

type LinkButtonProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode };

export function LinkButton({ variant, size, className, icon, children, ...props }: LinkButtonProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}
