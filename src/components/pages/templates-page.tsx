import { Check, ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { JsonLd, faqJsonLd } from "@/components/marketing/json-ld";
import { PageIconTile } from "@/components/marketing/icons";
import { OpenEditor } from "@/components/marketing/open-editor";
import { Container, CtaBand, Faq, SectionHeading } from "@/components/marketing/sections";
import { TEMPLATE_PAGES, TEMPLATES_INDEX, type TemplatePageData } from "@/content/templates";
import type { Locale } from "@/content/types";
import { Link } from "@/i18n/navigation";
import { breadcrumbJsonLd, localePath, webAppJsonLd } from "@/lib/structured-data";

function Breadcrumb({ items, label }: { items: { name: string; href?: string }[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-8 flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted">
      {items.map((it, i) => (
        <span key={it.name} className="flex items-center gap-1.5">
          {i > 0 ? <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" /> : null}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink">
              {it.name}
            </Link>
          ) : (
            <span className="text-ink">{it.name}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** A small preview of a template's layout, drawn with tokens (no screenshots needed). */
function TemplateThumb({ page }: { page: TemplatePageData }) {
  const vertical = page.ratio === "9:16";
  const square = page.ratio === "1:1";
  return (
    <span className="sunset-night relative grid place-items-center overflow-hidden rounded-card bg-night" style={{ aspectRatio: vertical ? "9 / 16" : square ? "1 / 1" : "16 / 9", maxHeight: 220 }} aria-hidden="true">
      <span className="absolute inset-x-[18%] top-[42%] h-[9%] rounded-pill bg-sunset" />
      <span className="absolute inset-x-[30%] top-[56%] h-[4%] rounded-pill bg-surface/60" />
      {page.template === "lower-third" ? <span className="absolute start-[6%] bottom-[10%] h-[14%] w-[44%] rounded-[8px] bg-sunset-2/90" /> : null}
      {page.template === "product-promo" ? <span className="absolute end-[10%] top-[8%] size-[22%] rounded-pill bg-sunset-1" /> : null}
      {page.template === "podcast-clip" ? <span className="absolute inset-x-0 bottom-0 h-[2%] bg-sunset-1" /> : null}
    </span>
  );
}

export async function TemplatesIndexPage({ locale }: { locale: Locale }) {
  const c = TEMPLATES_INDEX[locale];
  const t = await getTranslations("templatesPage");
  const tp = await getTranslations("page");
  const path = localePath(locale, "/templates");
  return (
    <>
      <JsonLd
        data={[
          webAppJsonLd({ name: c.h1, description: c.description, path, locale }),
          breadcrumbJsonLd([
            { name: "AngCut", path: localePath(locale) },
            { name: t("breadcrumb"), path },
          ]),
        ]}
      />
      <section className="sunset-day">
        <Container className="py-14 text-center lg:py-20">
          <Breadcrumb label={tp("breadcrumb")} items={[{ name: "AngCut", href: "/" }, { name: t("breadcrumb") }]} />
          <PageIconTile icon="layout-template" className="mx-auto size-14" />
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{c.h1}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">{c.intro}</p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <OpenEditor tool="templates" page="templates" placement="hero">
              {t("ctaTitle")}
            </OpenEditor>
            <p className="text-sm text-muted">{tp("heroNote")}</p>
          </div>
        </Container>
      </section>
      <section className="py-20" aria-labelledby="all">
        <Container>
          <SectionHeading id="all" title={t("allTitle")} />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATE_PAGES.map((p) => (
              <li key={p.slug} className="flex flex-col rounded-card border border-border bg-surface p-4">
                <TemplateThumb page={p} />
                <h2 className="mt-4 text-lg font-semibold">{p.copy[locale].navTitle}</h2>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{p.copy[locale].intro}</p>
                <Link href={`/templates/${p.slug}`} className="mt-4 text-sm font-semibold text-brand hover:underline">
                  {t("open")}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <HowSection />
      <CtaBand title={t("ctaTitle")} body={c.intro} label={t("ctaTitle")} tool="templates" page="templates" note={tp("ctaNote")} />
    </>
  );
}

async function HowSection() {
  const t = await getTranslations("templatesPage");
  const steps = [0, 1, 2].map((i) => ({ title: t(`steps.${i}.title`), body: t(`steps.${i}.body`) }));
  return (
    <section className="bg-surface py-20" aria-labelledby="how">
      <Container>
        <SectionHeading id="how" title={t("howTitle")} />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-card border border-border bg-canvas p-6">
              <span className="grid size-9 place-items-center rounded-pill bg-brand-soft font-semibold text-brand">{i + 1}</span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export async function TemplateDetailPage({ page, locale }: { page: TemplatePageData; locale: Locale }) {
  const c = page.copy[locale];
  const t = await getTranslations("templatesPage");
  const tp = await getTranslations("page");
  const path = localePath(locale, `/templates/${page.slug}`);
  const others = TEMPLATE_PAGES.filter((p) => p.slug !== page.slug).slice(0, 6);
  const pageId = `template-${page.slug}`;
  return (
    <>
      <JsonLd
        data={[
          webAppJsonLd({ name: c.h1, description: c.description, path, locale }),
          faqJsonLd(c.faqs),
          breadcrumbJsonLd([
            { name: "AngCut", path: localePath(locale) },
            { name: t("breadcrumb"), path: localePath(locale, "/templates") },
            { name: c.navTitle, path },
          ]),
        ]}
      />
      <section className="sunset-day">
        <Container className="py-14 lg:py-20">
          <Breadcrumb label={tp("breadcrumb")} items={[{ name: "AngCut", href: "/" }, { name: t("breadcrumb"), href: "/templates" }, { name: c.navTitle }]} />
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="text-center lg:text-start">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{c.h1}</h1>
              <p className="mt-5 text-lg leading-relaxed text-muted">{c.intro}</p>
              <p className="mt-3 text-sm text-muted" dir="auto">
                {t("ratio", { ratio: page.ratio })}
              </p>
              <div className="mt-8 flex flex-col items-center gap-3 lg:items-start">
                <OpenEditor tool="templates" template={page.template} page={pageId} placement="hero">
                  {c.cta}
                </OpenEditor>
                <p className="text-sm text-muted">{tp("heroNote")}</p>
              </div>
            </div>
            <div className="mx-auto w-full max-w-md">
              <TemplateThumb page={page} />
            </div>
          </div>
        </Container>
      </section>
      <section className="py-16" aria-labelledby="uses">
        <Container className="max-w-3xl">
          <h2 id="uses" className="text-2xl font-semibold">
            {t("usesTitle")}
          </h2>
          <ul className="mt-6 space-y-3">
            {c.uses.map((u) => (
              <li key={u} className="flex gap-3">
                <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                <span className="leading-relaxed">{u}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <HowSection />
      <section className="py-20" aria-labelledby="faq">
        <Container>
          <SectionHeading id="faq" title={tp("faqTitle")} />
          <div className="mt-10">
            <Faq faqs={c.faqs} />
          </div>
        </Container>
      </section>
      <section className="bg-surface py-20" aria-labelledby="more">
        <Container>
          <SectionHeading id="more" title={t("allTitle")} />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/templates/${o.slug}`} className="flex items-center gap-3 rounded-card border border-border bg-canvas p-4 font-semibold hover:border-brand/40">
                  {o.copy[locale].navTitle}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <CtaBand title={t("ctaTitle")} body={c.intro} label={c.cta} tool="templates" template={page.template} page={pageId} note={tp("ctaNote")} />
    </>
  );
}
