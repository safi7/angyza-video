import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-card border border-border bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 transition-[border-color,box-shadow] outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "py-3 leading-relaxed resize-none", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(control, "h-10 appearance-none pr-9 text-sm")} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-ink", className)} {...props} />;
}

export function FieldHint({ children, error, id }: { children: ReactNode; error?: boolean; id?: string }) {
  return (
    <p id={id} className={cn("mt-1.5 text-xs", error ? "text-error" : "text-muted")}>
      {children}
    </p>
  );
}
