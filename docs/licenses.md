# Third-party licences

AngCut ships these libraries and fonts to the browser. All allow free commercial use. Keep this list current when
dependencies change (`node -p "require('./node_modules/<pkg>/package.json').license"`).

## Code

| Package | Licence | Notes |
| --- | --- | --- |
| mediabunny | MPL-2.0 | Media demux, decode, encode, mux. Unmodified; MPL applies per file, so our own code stays ours. |
| @mediabunny/aac-encoder | MPL-2.0 | Contains a WASM build of FFmpeg's AAC encoder (FFmpeg: LGPL-2.1+). Loaded only when the browser has no AAC encoder. |
| @mediabunny/mp3-encoder | MPL-2.0 | Contains a WASM build of the [LAME MP3 Encoder](https://lame.sourceforge.io/) (LGPL). Loaded only for MP3 export. |
| gifenc | MIT | GIF export. |
| heic2any | MIT | HEIC photo import. |
| zustand, immer | MIT | Editor state and undo. |
| lucide, lucide-react | ISC | UI icons and the icon elements users add to videos. |
| next, react, next-intl, zod, @supabase/* | MIT | App framework. |

The LGPL parts are separate WASM modules loaded at run time and not modified, which meets the LGPL's relinking terms.
If we ever patch them, publish the patched source.

## Fonts

| Font | Licence |
| --- | --- |
| Sora, Vazirmatn (UI) | OFL-1.1 |
| Inter, Lato, Montserrat, Poppins, Roboto, Open Sans, Oswald, Bebas Neue, Playfair Display, Merriweather, Anton, Pacifico, Lobster, Dancing Script, Vazirmatn (text in videos) | OFL-1.1 |
| Permanent Marker (text in videos) | Apache-2.0 |

Fonts are self-hosted from `public/fonts` (copied from @fontsource by `scripts/copy-fonts.mjs`). Text rendered into an
exported video is not a font redistribution, so users can use these fonts in their videos freely.
