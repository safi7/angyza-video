import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

export const OG_SIZE = { width: 1200, height: 630 };

const fontDir = path.join(process.cwd(), "src/assets/fonts");

/** Branded 1200x630 Open Graph image in the Sunset style of the brand kit banners (Sora, kit colours). */
export async function brandOgImage({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const [semibold, regular, mark] = await Promise.all([
    readFile(path.join(fontDir, "Sora-SemiBold.woff")),
    readFile(path.join(fontDir, "Sora-Regular.woff")),
    readFile(path.join(process.cwd(), "public/brand/mark-512.png")),
  ]);
  const c = brand.colors;
  const gradient = `linear-gradient(135deg, ${c["sunset-1"]} 0%, ${c["sunset-2"]} 55%, ${c["sunset-3"]} 100%)`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: `radial-gradient(circle at 85% 10%, ${c["glow-peach"]}, ${c["glow-peach"]}00 50%), radial-gradient(circle at 100% 100%, ${c["glow-blush"]}, ${c["glow-blush"]}00 50%), ${c.cream}`,
          fontFamily: "Sora",
          color: c.ink,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${mark.toString("base64")}`} width={64} height={64} alt="" />
          <div style={{ display: "flex", fontSize: 40, fontWeight: 600 }}>
            Ang<span style={{ backgroundImage: gradient, backgroundClip: "text", color: "transparent" }}>Cut</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 600, backgroundImage: gradient, backgroundClip: "text", color: "transparent" }}>{eyebrow}</div>
          <div style={{ fontSize: 68, fontWeight: 600, lineHeight: 1.08, letterSpacing: -2, marginTop: 12, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 30, color: c.muted, marginTop: 20, maxWidth: 980 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 26, fontWeight: 600, color: c.ink }}>{brand.domain}</div>
          <div style={{ display: "flex", backgroundImage: gradient, color: c.surface, fontSize: 26, fontWeight: 600, padding: "14px 32px", borderRadius: 9999 }}>
            Free, no watermark
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Sora", data: semibold, weight: 600, style: "normal" },
        { name: "Sora", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}
