import { Check, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { JsonLd, faqJsonLd } from "@/components/marketing/json-ld";
import { PAGE_ICON, PageIconTile } from "@/components/marketing/icons";
import { OpenEditor } from "@/components/marketing/open-editor";
import { Container, CtaBand, Faq, SectionHeading } from "@/components/marketing/sections";
import { HOME } from "@/content/home";
import { TASK_PAGES } from "@/content/tasks";
import type { Locale } from "@/content/types";
import { PLATFORMS } from "@/engine/presets";
import { Link } from "@/i18n/navigation";
import { localePath, organizationJsonLd, webAppJsonLd } from "@/lib/structured-data";
import { EditorMock } from "./editor-mock";

export async function HomePage({ locale }: { locale: Locale }) {
  const c = HOME[locale];
  const t = await getTranslations("page");
  return (
    <>
      <JsonLd data={[webAppJsonLd({ name: "AngCut", description: c.description, path: localePath(locale), locale }), organizationJsonLd(), faqJsonLd(c.faqs)]} />
      <section className="sunset-day relative overflow-hidden">
        <Container className="grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:py-24">
          <div>
            <p className="text-sm font-semibold text-brand">{c.eyebrow}</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{c.h1}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{c.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <OpenEditor page="home" placement="hero">
                {c.cta}
              </OpenEditor>
              <a href="#tools" className="inline-flex h-12 items-center rounded-pill border border-border bg-surface px-6 font-semibold text-ink hover:bg-ink-soft">
                {c.secondaryCta}
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {c.badges.map((b) => (
                <li key={b} className="flex items-center gap-1.5">
                  <Check className="size-4 text-success" aria-hidden="true" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <EditorMock />
        </Container>
      </section>

      <section className="py-20" aria-labelledby="features">
        <Container>
          <SectionHeading id="features" title={c.featuresTitle} body={c.featuresIntro} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.features.map((f) => (
              <div key={f.title} className="rounded-card border border-border bg-surface p-6 shadow-card">
                <PageIconTile icon={f.icon} />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section id="tools" className="scroll-mt-20 bg-surface py-20" aria-labelledby="tools-title">
        <Container>
          <SectionHeading id="tools-title" title={c.toolsTitle} body={c.toolsIntro} />
          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TASK_PAGES.map((p) => {
              const Icon = PAGE_ICON[p.icon];
              return (
                <li key={p.slug}>
                  <Link href={`/${p.slug}`} className="flex h-full items-start gap-3 rounded-card border border-border bg-canvas p-4 transition-colors hover:border-brand/40">
                    <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold">{p.copy[locale].navTitle}</span>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{p.copy[locale].intro}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <section className="py-20" aria-labelledby="steps">
        <Container>
          <SectionHeading id="steps" title={c.stepsTitle} />
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {c.steps.map((s, i) => (
              <li key={s.title} className="rounded-card border border-border bg-surface p-6">
                <span className="grid size-9 place-items-center rounded-pill bg-brand-soft font-semibold text-brand">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="bg-surface py-20" aria-labelledby="platforms">
        <Container>
          <SectionHeading id="platforms" title={c.platformsTitle} body={c.platformsIntro} />
          <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2">
            {PLATFORMS.map((p) => (
              <li key={p.id}>
                <OpenEditor page="home" placement={`platform_${p.id}`} plain className="inline-flex items-center gap-2 rounded-pill border border-border bg-canvas px-4 py-2 text-sm hover:border-brand/40" >
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-muted" dir="ltr">{p.ratio}</span>
                </OpenEditor>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-20" aria-labelledby="privacy">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="icon-tile grid size-12 place-items-center rounded-card">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </span>
            <h2 id="privacy" className="mt-5 text-3xl font-semibold">{c.privacyTitle}</h2>
            <p className="mt-3 text-lg leading-relaxed text-muted">{c.privacyBody}</p>
          </div>
          <ul className="space-y-3">
            {c.privacyPoints.map((p) => (
              <li key={p} className="flex gap-3 rounded-card border border-border bg-surface p-4">
                <Check className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-surface py-20" aria-labelledby="faq">
        <Container>
          <SectionHeading id="faq" title={c.faqTitle} />
          <div className="mt-10">
            <Faq faqs={c.faqs} />
          </div>
        </Container>
      </section>

      <CtaBand title={c.ctaTitle} body={c.ctaBody} label={c.cta} page="home" note={t("ctaNote")} />
    </>
  );
}
