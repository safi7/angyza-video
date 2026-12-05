# AngCut

Free online video editor that runs in the browser: video.angyza.com. Part of [Angyza](https://www.angyza.com).

Trim, cut, split, merge, crop, resize for any platform, rotate, speed, text, shapes, icons, emoji, filters,
colour adjustments, transitions, animations, music and audio mixing. Export MP4, WebM, GIF, MP3/WAV/M4A/OGG
or a still frame. Nothing is uploaded: files are read and encoded on the user's device.

## Run

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3103
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js on port 3103 |
| `npm run check` | typecheck, lint, brand check, content check, tests |
| `npm run brand:sync` | copy the Sunset brand kit and render the default OG image |

## Docs

- `docs/PRD.md` product spec, `docs/PLAN.md` the 4 phases, `docs/phase-1-features.md` and `docs/phase-2-features.md`
  what has shipped.
- `docs/licenses.md` third-party code and fonts.
- `AGENTS.md` rules for contributors and coding agents.
