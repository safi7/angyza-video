import { Check, ChevronRight, Lightbulb } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { JsonLd, faqJsonLd } from "@/components/marketing/json-ld";
import { PAGE_ICON, PageIconTile } from "@/components/marketing/icons";
import { OpenEditor } from "@/components/marketing/open-editor";
import { Container, CtaBand, Faq, SectionHeading } from "@/components/marketing/sections";
import { getTaskPage } from "@/content/tasks";
import type { Locale, TaskPage as TaskPageData } from "@/content/types";
import { Link } from "@/i18n/navigation";
import { breadcrumbJsonLd, localePath, webAppJsonLd } from "@/lib/structured-data";

export async function TaskPage({ page, locale }: { page: TaskPageData; locale: Locale }) {
  const c = page.copy[locale];
  const t = await getTranslations("page");
  const path = localePath(locale, `/${page.slug}`);
  const related = page.related.map((s) => getTaskPage(s)).filter((p): p is TaskPageData => Boolean(p));
  const pageId = page.slug;
  return (
    <>
      <JsonLd
        data={[
          webAppJsonLd({ name: c.h1, description: c.description, path, locale, features: c.features.map((f) => f.title) }),
          faqJsonLd(c.faqs),
          breadcrumbJsonLd([
            { name: "AngCut", path: localePath(locale) },
            { name: c.navTitle, path },
          ]),
        ]}
      />
      <section className="sunset-day">
        <Container className="py-14 text-center lg:py-20">
          <nav aria-label={t("breadcrumb")} className="mb-8 flex items-center justify-center gap-1.5 text-sm text-muted">
            <Link href="/" className="hover:text-ink">
              AngCut
            </Link>
            <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            <span className="text-ink">{c.navTitle}</span>
          </nav>
          <PageIconTile icon={page.icon} className="mx-auto size-14" />
          <p className="mt-5 text-sm font-semibold text-brand">{c.eyebrow}</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{c.h1}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">{c.intro}</p>
          <div className="mt-8 flex flex-col items-center gap-3">
            <OpenEditor tool={page.tool} page={pageId} placement="hero">
              {c.cta}
            </OpenEditor>
            <p className="text-sm text-muted">{t("heroNote")}</p>
          </div>
        </Container>
      </section>

      <section className="py-20" aria-labelledby="how">
        <Container>
          <SectionHeading id="how" title={t("howTitle", { task: c.navTitle.toLowerCase() })} />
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

      <section className="bg-surface py-20" aria-labelledby="features">
        <Container>
          <SectionHeading id="features" title={t("featuresTitle")} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.features.map((f) => (
              <div key={f.title} className="rounded-card border border-border bg-canvas p-6">
                <PageIconTile icon={f.icon} />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {c.guide?.length ? (
        <section className="py-20" aria-label={c.navTitle}>
          <Container className="max-w-3xl space-y-12">
            {c.guide.map((g, i) => (
              <div key={g.title}>
                <h2 id={`guide-${i}`} className="text-2xl font-semibold tracking-tight">
                  {g.title}
                </h2>
                {g.paragraphs.map((para) => (
                  <p key={para.slice(0, 40)} className="mt-4 text-lg leading-relaxed text-muted">
                    {para}
                  </p>
                ))}
              </div>
            ))}
          </Container>
        </section>
      ) : null}

      <section className={c.guide?.length ? "bg-surface py-20" : "py-20"} aria-labelledby="tips">
        <Container className="max-w-3xl">
          <h2 id="tips" className="flex items-center gap-2 text-2xl font-semibold">
            <Lightbulb className="size-6 text-brand" aria-hidden="true" />
            {t("tipsTitle")}
          </h2>
          <ul className="mt-6 space-y-3">
            {c.tips.map((tip) => (
              <li key={tip} className="flex gap-3">
                <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-surface py-20" aria-labelledby="faq">
        <Container>
          <SectionHeading id="faq" title={t("faqTitle")} />
          <div className="mt-10">
            <Faq faqs={c.faqs} />
          </div>
        </Container>
      </section>

      {related.length ? (
        <section className="py-20" aria-labelledby="related">
          <Container>
            <SectionHeading id="related" title={t("relatedTitle")} />
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => {
                const Icon = PAGE_ICON[r.icon];
                return (
                  <li key={r.slug}>
                    <Link href={`/${r.slug}`} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 font-semibold hover:border-brand/40">
                      <Icon className="size-5 text-brand" aria-hidden="true" />
                      {r.copy[locale].navTitle}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>
      ) : null}

      <CtaBand title={t("ctaTitle")} body={c.intro} label={c.cta} tool={page.tool} page={pageId} note={t("ctaNote")} />
    </>
  );
}
