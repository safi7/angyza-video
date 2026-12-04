/**
 * Brand source of truth for code that cannot read CSS variables (Open Graph images, manifest, emails,
 * theme-color). Brand kit: Sunset (docs/brand.md), shared by every Angyza site.
 *
 * The same hex values live as CSS tokens in src/app/globals.css under the same names (keys = CSS custom
 * property names). `npm run check:brand` fails if they drift apart or if a hex color appears anywhere else in src/.
 */
export const brand = {
  name: "AngCut",
  parentName: "Angyza",
  domain: "video.angyza.com",
  parentDomain: "angyza.com",
  tagline: "Edit videos in your browser. Free, private, no watermark.",
  shortDescription:
    "AngCut is a free online video editor. Trim, cut, merge, add text and music, resize for any platform and export with no watermark.",
  colors: {
    "sunset-1": "#F97316",
    "sunset-2": "#F43F5E",
    "sunset-3": "#EC4899",
    ink: "#14141F",
    muted: "#5B5B6B",
    surface: "#FFFFFF",
    cream: "#FFF7ED",
    "glow-peach": "#FED7AA",
    "glow-apricot": "#FDBA74",
    "glow-pink": "#F9A8D4",
    "glow-blush": "#FBCFE8",
    success: "#16A34A",
    warning: "#D97706",
    error: "#DC2626",
  },
  /** Browser theme colour from the brand kit. */
  themeColor: "#F43F5E",
  radius: { card: 12, pill: 9999 },
  iconStrokeWidth: 1.75,
} as const;

export type BrandColor = keyof typeof brand.colors;

/** Page title format: "Page name | AngCut" */
export function pageTitle(pageName?: string) {
  return pageName ? `${pageName} | ${brand.name}` : `${brand.name}: free online video editor`;
}
