# Angyza brand system: Sunset

The source of truth for how every Angyza site looks: angyza.com, ai.angyza.com and qabala.angyza.com.
Assets come from the brand kit folder `../angyza-brand-kit-sunset` (logos, icons, banners, avatars).
Never redraw, recolour, rotate, stretch or outline the mark. Use the kit files as they are.

## Colours

Only these hex values exist in code, in exactly two files per repo (`globals.css` and `brand.ts`):

| Token | Hex | Role |
| --- | --- | --- |
| `--sunset-1` | #F97316 | Orange, gradient start |
| `--sunset-2` | #F43F5E | Rose, gradient middle, browser theme colour |
| `--sunset-3` | #EC4899 | Pink, gradient end |
| `--ink` | #14141F | Text, dark surfaces |
| `--muted` | #5B5B6B | Secondary text |
| `--surface` | #FFFFFF | Cards, panels, inputs |
| `--cream` | #FFF7ED | Warm background, hero bands |
| `--glow-peach` | #FED7AA | Soft glow |
| `--glow-apricot` | #FDBA74 | Soft glow |
| `--glow-pink` | #F9A8D4 | Soft glow |
| `--glow-blush` | #FBCFE8 | Soft glow |
| `--success` | #16A34A | Status only |
| `--warning` | #D97706 | Status only |
| `--error` | #DC2626 | Status only |

Everything else is derived from those with `color-mix()`, in CSS only. The shared block is below; paste it
as is. The token *names* Angyza AI already uses (`brand`, `brand-hover`, `brand-soft`, `accent`, `canvas`,
`border`...) keep working, with Sunset values.

| Derived token | Made from | Use |
| --- | --- | --- |
| `--brand` | rose 82% + ink | Links, active states, small solid fills. Passes WCAG AA on white and cream. |
| `--brand-hover` | rose 70% + ink | Hover/pressed for `--brand` |
| `--accent` | orange 74% + ink | The one highlight per screen (Angyza AI credit counter). AA on white. |
| `--canvas` | cream 55% + white | Page background |
| `--border` | orange 13% + white | Card and input borders (warm, never grey) |
| `--brand-soft`, `--brand-softer` | rose 10% / 5% + white | Tinted chips, selected rows |
| `--accent-soft` | orange 12% + white | Highlight backgrounds |

### Gradient
- `--sunset`: `linear-gradient(135deg, var(--sunset-1) 0%, var(--sunset-2) 55%, var(--sunset-3) 100%)`.
  Big fills, icon tiles, progress bars, decorative strokes, gradient text on headings of 24px or more.
- `--sunset-deep`: the same stops mixed with 14% ink. Primary buttons (white text stays readable).
- Never put body text in gradient. Never put the gradient mark on the gradient.

### Two surfaces
| Surface | Class | Looks like | Use |
| --- | --- | --- | --- |
| Day (default) | `.sunset-day` | Cream with peach and pink glows, like the banners | Heroes, feature bands, auth pages |
| Night | `.sunset-night` | Ink with rose and orange glows | Qabala (its app and its cards), CTA bands, footers of big pages |

Angyza AI lives on Day. Qabala lives on Night, so the two tools stay easy to tell apart while sharing one brand.

## Type
- **Sora** for all Latin text: headings SemiBold (600) with tracking -1.5%, body Regular (400). Self-hosted
  (variable woff2, SIL OFL), never loaded from Google at runtime.
- **Vazirmatn** for Pashto and Dari UI (Sora has no Arabic script). Applied under `dir="rtl"`.
- **Amiri** only inside Qabala deed documents (print style).
- Open Graph images use Sora 400/600 `.woff` files (Satori can't read woff2).

## Shape and depth
- Corners: 12px cards and inputs (`rounded-card`), pills for buttons (`rounded-pill`), 20 to 24px for big panels.
- Shadows are warm (tinted with rose), never grey: `shadow-card`, `shadow-float`, `shadow-brand` (under primary
  buttons), `shadow-device` (phones and documents).
- Cards: white on the cream canvas, warm border, `shadow-card`. On hover: lift 2px, `shadow-float`, border turns
  rose 30%. Feature icons sit in a small gradient tile (`.icon-tile`) with a white icon.
- Decoration: the orbit from the mark, as a large faint arc behind heroes (`<Orbit/>`), and soft glows. No stock
  photos, no flat grey boxes.

## Logo use
| Place | File |
| --- | --- |
| Header on light | `lockup-light.svg` (angyza.com, Qabala uses its own name plus "by Angyza") |
| Header on dark | `lockup-dark.svg` |
| Angyza AI header | `lockup-ai-light.svg` / `lockup-ai-dark.svg` ("AI" stays gradient, never ink) |
| Icon on its own | `mark.svg` (24px minimum) |
| Favicon, app icons | `web/favicon.ico`, `web/favicon.svg`, `web/apple-touch-icon.png`, `web/icon-192.png`, `web/icon-512.png` |
| Social profiles | `social/avatar/avatar-light-*` (dark UIs: `avatar-dark-*`) |

Qabala's own mark: an ink rounded tile with "ق" in the Sunset gradient. It's generated from Vazirmatn in the
qabala repo, so Qabala and Angyza are distinct on a phone's home screen.

## The shared token block

Paste into `globals.css` after `@import "tailwindcss";`. Keep it identical in all three repos.

```css
:root {
  --sunset-1: #F97316;
  --sunset-2: #F43F5E;
  --sunset-3: #EC4899;
  --ink: #14141F;
  --muted: #5B5B6B;
  --surface: #FFFFFF;
  --cream: #FFF7ED;
  --glow-peach: #FED7AA;
  --glow-apricot: #FDBA74;
  --glow-pink: #F9A8D4;
  --glow-blush: #FBCFE8;
  --success: #16A34A;
  --warning: #D97706;
  --error: #DC2626;

  /* Derived. Never add hex values below this line. */
  --brand: color-mix(in oklab, var(--sunset-2) 82%, var(--ink));
  --brand-hover: color-mix(in oklab, var(--sunset-2) 70%, var(--ink));
  --accent: color-mix(in oklab, var(--sunset-1) 74%, var(--ink));
  --canvas: color-mix(in oklab, var(--cream) 55%, var(--surface));
  --border: color-mix(in oklab, var(--sunset-1) 13%, var(--surface));
  --brand-soft: color-mix(in oklab, var(--sunset-2) 10%, var(--surface));
  --brand-softer: color-mix(in oklab, var(--sunset-2) 5%, var(--surface));
  --brand-ring: color-mix(in oklab, var(--sunset-2) 35%, transparent);
  --accent-soft: color-mix(in oklab, var(--sunset-1) 12%, var(--surface));
  --success-soft: color-mix(in oklab, var(--success) 12%, var(--surface));
  --warning-soft: color-mix(in oklab, var(--warning) 12%, var(--surface));
  --error-soft: color-mix(in oklab, var(--error) 10%, var(--surface));
  --ink-soft: color-mix(in oklab, var(--ink) 4%, var(--surface));
  --overlay: color-mix(in oklab, var(--ink) 55%, transparent);
  --night: var(--ink);
  --night-raised: color-mix(in oklab, var(--surface) 6%, var(--ink));
  --night-border: color-mix(in oklab, var(--surface) 12%, var(--ink));

  --sunset: linear-gradient(135deg, var(--sunset-1) 0%, var(--sunset-2) 55%, var(--sunset-3) 100%);
  --sunset-deep: linear-gradient(
    135deg,
    color-mix(in oklab, var(--sunset-1) 86%, var(--ink)) 0%,
    color-mix(in oklab, var(--sunset-2) 86%, var(--ink)) 55%,
    color-mix(in oklab, var(--sunset-3) 86%, var(--ink)) 100%
  );
}

@theme {
  --radius-card: 12px;
  --radius-pill: 9999px;
}

@theme inline {
  --color-sunset-1: var(--sunset-1);
  --color-sunset-2: var(--sunset-2);
  --color-sunset-3: var(--sunset-3);
  --color-cream: var(--cream);
  --color-glow-peach: var(--glow-peach);
  --color-glow-apricot: var(--glow-apricot);
  --color-glow-pink: var(--glow-pink);
  --color-glow-blush: var(--glow-blush);
  --color-brand: var(--brand);
  --color-brand-hover: var(--brand-hover);
  --color-brand-soft: var(--brand-soft);
  --color-brand-softer: var(--brand-softer);
  --color-accent: var(--accent);
  --color-accent-soft: var(--accent-soft);
  --color-ink: var(--ink);
  --color-ink-soft: var(--ink-soft);
  --color-muted: var(--muted);
  --color-surface: var(--surface);
  --color-canvas: var(--canvas);
  --color-border: var(--border);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);
  --color-warning-soft: var(--warning-soft);
  --color-error: var(--error);
  --color-error-soft: var(--error-soft);
  --color-overlay: var(--overlay);
  --color-night: var(--night);
  --color-night-raised: var(--night-raised);
  --color-night-border: var(--night-border);

  --font-sans: var(--font-sora), ui-sans-serif, system-ui, sans-serif;

  --shadow-card: 0 1px 2px color-mix(in oklab, var(--sunset-2) 6%, transparent),
    0 6px 20px -8px color-mix(in oklab, var(--sunset-2) 14%, transparent);
  --shadow-float: 0 2px 6px color-mix(in oklab, var(--sunset-2) 8%, transparent),
    0 28px 56px -16px color-mix(in oklab, var(--sunset-2) 26%, transparent);
  --shadow-brand: 0 10px 28px -10px color-mix(in oklab, var(--sunset-2) 70%, transparent);
  --shadow-device: 0 40px 80px -24px color-mix(in oklab, var(--ink) 35%, transparent),
    0 12px 28px -12px color-mix(in oklab, var(--sunset-2) 25%, transparent);
}

@layer components {
  .bg-sunset { background-image: var(--sunset); }
  .bg-sunset-deep { background-image: var(--sunset-deep); }
  .text-sunset {
    background-image: var(--sunset);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  /* Day: cream with soft glows, like the banners. */
  .sunset-day {
    background-color: var(--cream);
    background-image:
      radial-gradient(45% 60% at 85% 10%, color-mix(in oklab, var(--glow-peach) 80%, transparent), transparent 70%),
      radial-gradient(40% 55% at 100% 100%, color-mix(in oklab, var(--glow-blush) 85%, transparent), transparent 70%),
      radial-gradient(35% 45% at 0% 100%, color-mix(in oklab, var(--glow-peach) 45%, transparent), transparent 70%);
  }
  /* Night: ink with rose and orange glows. */
  .sunset-night {
    background-color: var(--ink);
    color: var(--surface);
    background-image:
      radial-gradient(50% 60% at 90% 0%, color-mix(in oklab, var(--sunset-2) 30%, transparent), transparent 70%),
      radial-gradient(45% 55% at 0% 100%, color-mix(in oklab, var(--sunset-1) 22%, transparent), transparent 70%),
      radial-gradient(30% 40% at 60% 60%, color-mix(in oklab, var(--sunset-3) 12%, transparent), transparent 70%);
  }
  /* A gradient tile for feature icons; the icon inside is white. */
  .icon-tile {
    background-image: var(--sunset);
    color: var(--surface);
    box-shadow: var(--shadow-brand);
  }
  /* A 1px gradient border (put it on a card with a surface background). */
  .border-sunset {
    border: 1px solid transparent;
    background:
      linear-gradient(var(--surface), var(--surface)) padding-box,
      var(--sunset) border-box;
  }
}
```

## Buttons
| Variant | Look | Use |
| --- | --- | --- |
| Primary | `bg-sunset-deep` fill, white text, `shadow-brand`, hover: brightness 1.05 and lift | One main action per area |
| Secondary | White, warm border, ink text; hover border rose 30% | Everything else |
| Ghost | Text only, hover `bg-brand-softer` | Toolbars, menus |
| On night | White fill with ink text, or `bg-sunset-deep` | CTAs on `.sunset-night` |

## Checks
Each repo's brand check fails on: hex values outside `globals.css` and `brand.ts`, Tailwind palette classes,
old brand colours (#5B4BFF, #0A3D22, #C8972A, `emerald-`, `green-`...), misspelled names, and old font imports.
