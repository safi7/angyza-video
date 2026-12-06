# AngCut launch checklist (out of beta)

The code side is done: the hub shows AngCut as live, the changelog has "AngCut is out of beta", and the docs no
longer say beta. These steps need the owner, in this order.

## 1. Before deploying

- [ ] Native review of the new Pashto and Dari strings (`src/i18n/locales/{ps,fa}/editor.json`: `voice`, `stock`,
      `smart.stabilize`, `smart.track`, `timeline.*`, `shortcuts.*`, `storage.*`; hub `content/tools/angcut.ts`: the
      clip-tools and audio feature cards).
- [ ] Listen to the 6 music tracks and the 12 sound effects once (Audio panel > Free music and sounds). Drop any that
      sound cheap: delete its line from `STOCK` in `src/engine/audio/stock.ts` and its name from the three
      `editor.json` files.
- [ ] Try Voice from text with your own script, and Stabilize on a real shaky phone clip.
- [ ] Real devices: an iPhone (Safari) and an Android phone (Chrome). Import, trim, add music, export. Recording a voice
      over in Safari.
- [ ] Commit both repos (angyza-video and angyza), and the uncommitted migration file in angeyzai.

## 2. Deploy

1. Deploy **angyza-video** (video.angyza.com) first, so every link from the hub works.
2. Check https://video.angyza.com/sitemap.xml loads and lists 174 URLs, and that `/editor` opens.
3. In the editor, make one voice (checks that the Hugging Face and jsDelivr downloads pass the CSP in production), add
   one music track, and export.
4. Deploy **angyza** (the hub).

## 3. Indexing (Search Console)

- [ ] Property `https://video.angyza.com`: submit `https://video.angyza.com/sitemap.xml` (or resubmit it).
- [ ] URL inspection → "Request indexing" for these, in order (Google limits how many you can request a day):
  1. `https://video.angyza.com/`
  2. `https://video.angyza.com/ps` and `https://video.angyza.com/fa`
  3. `https://video.angyza.com/video-maker`, `/trim-video`, `/add-music-to-video`, `/auto-subtitle-generator`,
     `/tiktok-video-editor`, `/compress-video`, `/video-to-gif`
  4. `https://video.angyza.com/templates`
  5. The new pages: `/stabilize-video`, `/text-to-speech-video`, `/motion-tracking-video`,
     `/free-music-for-videos`, `/sound-effects-for-video`
- [ ] Property `https://angyza.com`: request indexing for `/tools/angcut`, `/docs/angcut/stabilize`,
      `/docs/angcut/motion-tracking`, `/docs/angcut/voice-from-text`, `/docs/angcut/music-and-sounds`,
      `/tutorials/steady-a-shaky-phone-video` and `/tutorials/product-video-with-a-voice-from-text`.
- [ ] Bing (also feeds ChatGPT and Copilot search): in a terminal in angyza-video, run `npm run indexnow` once after
      each production deploy. It checks the key file is live, then sends every sitemap URL. To send only changed
      pages: `npm run indexnow -- /stabilize-video /ps/stabilize-video`. Once, in Bing Webmaster Tools, add the site
      (it can import it from Search Console) and submit the sitemap.
- [ ] A week later: Indexing → Pages, filtered by the video.angyza.com sitemap. The PRD 12 goal is 100% indexed.
      For any "Discovered, not indexed" page, request it again.

## 4. After deploy

- [ ] GA4, GTM and Looker Studio: follow [analytics-setup.md](analytics-setup.md) (new variables, custom
      definitions, BigQuery link).
- [ ] Screenshots: in angyza run `npm run screenshots -- angcut`, review the images, switch `heroShot` and the
      tutorial covers from the drawn mock to the real shots, and add the AngCut "Real examples" block to
      `src/components/tools/showcase.tsx`.
- [ ] Watch `video_export_failed` and `video_error` in GA4 for the first week.
