import localFont from "next/font/local";

/** Sora, self-hosted (SIL Open Font License). The Angyza brand font for all UI: headings 600, body 400. */
export const sora = localFont({
  src: [
    { path: "./SoraVariable-latin.woff2", weight: "100 800", style: "normal" },
    { path: "./SoraVariable-latin-ext.woff2", weight: "100 800", style: "normal" },
  ],
  variable: "--font-sora",
  display: "swap",
});

/** Vazirmatn, self-hosted (SIL Open Font License). Pashto and Dari UI font. Sora has no Arabic script. */
export const vazirmatn = localFont({
  src: "./VazirmatnVariable.woff2",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "300 800",
  preload: false,
});
