import { brand } from "@/config/brand";
import { absoluteUrl, docsUrl } from "@/config/site";
import { HOME } from "@/content/home";
import { TASK_PAGES } from "@/content/tasks";
import { TEMPLATE_PAGES, TEMPLATES_INDEX } from "@/content/templates";

export const dynamic = "force-static";

/** A plain-text summary of the site for language-model crawlers (llmstxt.org). */
export function GET() {
  const lines = [
    `# ${brand.name}`,
    "",
    `> ${HOME.en.description}`,
    "",
    "AngCut is part of Angyza. It runs in the browser: files are read and exported on the user's device and are never uploaded. It is free, has no watermark and needs no account. Pages exist in English, Pashto (/ps) and Dari (/fa).",
    "",
    "## Tools",
    ...TASK_PAGES.map((p) => `- [${p.copy.en.navTitle}](${absoluteUrl(`/${p.slug}`)}): ${p.copy.en.description}`),
    "",
    "## Templates",
    `- [${TEMPLATES_INDEX.en.h1}](${absoluteUrl("/templates")}): ${TEMPLATES_INDEX.en.description}`,
    ...TEMPLATE_PAGES.map((p) => `- [${p.copy.en.navTitle}](${absoluteUrl(`/templates/${p.slug}`)}): ${p.copy.en.description}`),
    "",
    "## Help",
    `- [AngCut docs](${docsUrl})`,
    `- [Open the editor](${absoluteUrl("/editor")})`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
