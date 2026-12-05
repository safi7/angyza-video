import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { OpenEditor } from "./open-editor";

export function SectionHeading({ eyebrow, title, body, center = true, id }: { eyebrow?: string; title: string; body?: string; center?: boolean; id?: string }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className="text-sm font-semibold text-brand">{eyebrow}</p>}
      <h2 id={id} className="mt-2 text-3xl font-semibold sm:text-4xl">
        {title}
      </h2>
      {body && <p className="mt-3 text-lg leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

export function Faq({ faqs }: { faqs: { q: string; a: string }[] }) {
  return (
    <div className="mx-auto max-w-3xl divide-y divide-border rounded-card border border-border bg-surface">
      {faqs.map((f) => (
        <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
            {f.q}
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title, body, label, tool, template, page, note }: { title: string; body?: string; label: string; tool?: string; template?: string; page: string; note?: string }) {
  return (
    <section className="px-4 py-20 sm:px-6">
      <div className="bg-sunset-deep relative mx-auto max-w-5xl overflow-hidden rounded-[28px] px-6 py-14 text-center shadow-float sm:px-12">
        <div className="relative">
          <h2 className="text-3xl font-semibold text-surface sm:text-4xl">{title}</h2>
          {body && <p className="mx-auto mt-3 max-w-xl text-lg text-surface/85">{body}</p>}
          <OpenEditor tool={tool} template={template} page={page} placement="cta_band" variant="secondary" className="mt-8 border-transparent">
            {label}
          </OpenEditor>
          {note ? <p className="mt-3 text-sm text-surface/75">{note}</p> : null}
        </div>
      </div>
    </section>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}
