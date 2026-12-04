import { getTaskPage, TASK_SLUGS } from "@/content/tasks";
import { routing } from "@/i18n/routing";
import { brandOgImage, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "AngCut, free online video editor";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TASK_SLUGS.map((slug) => ({ locale, slug })));
}

/** The image text is English in every locale: the OG font (Sora) has no Arabic-script glyphs. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getTaskPage(slug);
  const c = page?.copy.en;
  return brandOgImage({
    eyebrow: c?.eyebrow ?? "Free online video editor",
    title: c?.h1 ?? "Edit videos in your browser",
    subtitle: "Free, no watermark, and your files never leave your device.",
  });
}
