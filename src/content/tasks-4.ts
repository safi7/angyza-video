import type { TaskPage } from "./types.ts";
/**
 * Phase 4 task pages. Only claim features from docs/phase-1-features.md to docs/phase-4-features.md.
 * UI labels in quotes match src/i18n/locales/<locale>/editor.json.
 */
export const PHASE4_PAGES: TaskPage[] = [
  {
    slug: "stabilize-video",
    tool: "stabilize",
    icon: "vibrate",
    updated: "2026-12-06",
    related: ["motion-tracking-video", "crop-video", "video-speed-changer", "tiktok-video-editor", "free-music-for-videos"],
    copy: {
      en: {
        navTitle: "Stabilize video",
        title: "Stabilize Video Online Free, Fix Shaky Video",
        description: "Fix shaky phone and handheld video in your browser. Pick Light, Medium or Strong, keep smooth pans, export MP4 with no watermark. Free, no upload.",
        eyebrow: "Video stabilizer",
        h1: "Stabilize shaky video online",
        intro: "AngCut smooths out the shake in a handheld clip and keeps the camera moves you meant. It all happens in your browser, so your video is never uploaded.",
        cta: "Stabilize a video",
        steps: [
          { title: "Add your clip", body: "Drop your shaky video on the preview. AngCut selects it and opens Smart tools on the right." },
          { title: "Pick a strength", body: "Under Stabilize, choose Light, Medium or Strong and press Stabilize. AngCut studies the clip in a few seconds per minute of video." },
          { title: "Check and export", body: "Play the clip. Try another strength instantly with Use this strength, then export an MP4 with no watermark." },
        ],
        features: [
          { icon: "vibrate", title: "Removes the shake, keeps the move", body: "Small jitters and bumps are smoothed out. Slow pans and walks stay, so the video still feels natural." },
          { icon: "sliders", title: "Three strengths", body: "Light zooms in about 6%, Medium about 10%, Strong about 16% for walking shots. Change it any time without waiting." },
          { icon: "film", title: "Handles cuts in the clip", body: "If your clip has several shots, each one is smoothed on its own, so a cut doesn't throw the rest off." },
          { icon: "lock", title: "Nothing is uploaded", body: "The motion is measured in your browser. No download, no account, and your video stays on your device." },
          { icon: "download", title: "Same look in the export", body: "What you see in the preview is what you export, with no black edges, in MP4, WebM or GIF up to 4K." },
        ],
        tips: [
          "Trim the fumbling at the start and end first: the steadier the rest, the less AngCut has to zoom in.",
          "Start with Medium. Pick Strong only for walking or running shots, because it zooms in more.",
          "One continuous shot works best. For an edited video, stabilize each clip on the timeline separately.",
          "Turn off Reverse and Remove background on the clip before you stabilize it.",
        ],
        faqs: [
          { q: "How does AngCut stabilize a video?", a: "It follows how the whole picture moves from frame to frame, works out the shake, and moves and zooms the picture a little against it. Smooth camera moves are kept." },
          { q: "Why does my stabilized video look slightly zoomed in?", a: "To hide the edges that move when the shake is removed, AngCut zooms in a little: about 6% on Light, 10% on Medium and 16% on Strong." },
          { q: "Can I stabilize a video from my phone?", a: "Yes. Open AngCut in your phone's browser or on a computer, add the clip and press Stabilize. Phone videos filmed while walking are what it's made for." },
          { q: "Does stabilizing reduce the video quality?", a: "The zoom is small, and you can export at the size of your original, up to 4K. Pick Light if you want to keep as much of the frame as possible." },
          { q: "Is the video stabilizer free?", a: "Yes. Stabilize is free with no watermark, no account and no export limit, like the rest of AngCut." },
          { q: "Can I undo stabilization?", a: "Yes. Press Turn off under Stabilize, or Ctrl+Z. The clip goes back to how it was." },
        ],
        guide: [
          {
            title: "When stabilizing helps, and when it can't",
            paragraphs: [
              "Stabilizing works best on clips where the camera shakes but the scene itself is clear: a walk down a street, a phone held out at a concert, a handheld shot of a room or a product. AngCut measures how the whole picture moves and removes the quick, jittery part of that movement.",
              "It can't fix motion blur. If a frame was already smeared because the camera moved during the exposure, that blur stays. It also works less well when most of the picture is moving on its own, such as water, crowds filling the frame or a screen recording. For those, a lighter strength usually looks better.",
            ],
          },
          {
            title: "Light, Medium or Strong: how to choose",
            paragraphs: [
              "Each strength smooths the camera path more and zooms in a little more to hide the edges. Light is for small hand tremors, Medium suits most handheld video, and Strong is for walking and very shaky footage.",
              "Because AngCut remembers what it learned about the clip, switching strength is instant. Play the clip, try another level with Use this strength, and keep the one where the picture is steady but you still have enough of the frame.",
            ],
          },
          {
            title: "Stabilize, then finish the edit",
            paragraphs: [
              "After stabilizing, the clip behaves like any other: trim it, crop it to 9:16 for TikTok or Reels, change its speed or add text and music. A Steady badge on the timeline shows which clips are stabilized, so you can check them before you export.",
            ],
          },
        ],
      },
      ps: {
        navTitle: "ویډیو ثابتول",
        title: "ویډیو آنلاین ثابت کړئ، لړزانده ویډیو سمه کړئ",
        description: "د موبایل لړزانده ویډیو په براوزر کې سمه کړئ. سپک، منځنی یا پیاوړی وټاکئ، نرم خوځښتونه ساتل کېږي، MP4 پرته له واټرمارکه. وړیا، اپلوډ نشته.",
        eyebrow: "د ویډیو ثابتوونکی",
        h1: "لړزانده ویډیو آنلاین ثابته کړئ",
        intro: "AngCut د لاس د کمرې لړزه نرموي او هغه خوځښتونه ساتي چې تاسو غوښتل. ټول کار ستاسو په براوزر کې کېږي، نو ویډیو مو هېڅکله نه اپلوډېږي.",
        cta: "ویډیو ثابته کړئ",
        steps: [
          { title: "کلیپ ورزیات کړئ", body: "خپله لړزانده ویډیو پر پریویو پرېږدئ. AngCut یې ټاکي او ښي خوا Smart tools خلاصوي." },
          { title: "کچه وټاکئ", body: "د «ثابتول» لاندې سپک، منځنی یا پیاوړی وټاکئ او «ثابت یې کړئ» کېکاږئ. د هرې دقیقې ویډیو لپاره څو ثانیې وخت نیسي." },
          { title: "وګورئ او ویې باسئ", body: "کلیپ پلې کړئ. بله کچه سمدستي وازمویئ، بیا MP4 پرته له واټرمارکه ویې باسئ." },
        ],
        features: [
          { icon: "vibrate", title: "لړزه لرې کوي، خوځښت ساتي", body: "وړې ټکانې او لړزې نرمېږي. ورو پین او پر پښو تګ پاتې کېږي، نو ویډیو طبیعي ښکاري." },
          { icon: "sliders", title: "درې کچې", body: "سپک شاوخوا ۶٪، منځنی ۱۰٪ او پیاوړی ۱۶٪ دننه زوم کوي. هر وخت یې پرته له انتظاره بدلولای شئ." },
          { icon: "film", title: "په کلیپ کې کټونه", body: "که کلیپ څو شاټونه ولري، هر یو یې جلا نرمېږي، نو یو کټ پاتې برخه نه خرابوي." },
          { icon: "lock", title: "هېڅ نه اپلوډېږي", body: "خوځښت ستاسو په براوزر کې اندازه کېږي. نه ډاونلوډ، نه حساب، ویډیو ستاسو پر وسیله پاتې کېږي." },
          { icon: "download", title: "په خروجي کې هماغه بڼه", body: "څه چې په پریویو کې وینئ، هماغه ویې باسئ، پرته له تورو څنډو، تر 4K پورې." },
        ],
        tips: [
          "لومړی د پیل او پای اضافي برخې پرې کړئ: څومره چې پاتې برخه ارامه وي، هومره لږ زوم ته اړتیا وي.",
          "له منځني پیل وکړئ. پیاوړی یوازې د تګ یا منډې شاټونو لپاره وټاکئ، ځکه ډېر زوم کوي.",
          "یو پرله‌پسې شاټ ښه نتیجه ورکوي. د اېډیټ شوې ویډیو هر کلیپ جلا ثابت کړئ.",
          "د ثابتولو مخکې په کلیپ کې برعکس او د شالید لرې کول بند کړئ.",
        ],
        faqs: [
          { q: "AngCut ویډیو څنګه ثابتوي؟", a: "دا د ټول انځور خوځښت له یو چوکاټ تر بل پورې څاري، لړزه پیدا کوي او انځور یې پر خلاف لږ خوځوي او زوم کوي. نرم خوځښتونه ساتل کېږي." },
          { q: "ثابته شوې ویډیو ولې لږ زوم شوې ښکاري؟", a: "د هغو څنډو د پټولو لپاره چې د لړزې له لرې کولو سره خوځېږي، AngCut لږ زوم کوي: سپک ۶٪، منځنی ۱۰٪ او پیاوړی ۱۶٪." },
          { q: "ایا د موبایل ویډیو ثابتولای شم؟", a: "هو. AngCut د موبایل په براوزر یا کمپیوټر کې خلاص کړئ، کلیپ ورزیات کړئ او «ثابت یې کړئ» کېکاږئ. د تګ پر مهال ثبت شوې ویډیوګانې یې اصلي هدف دی." },
          { q: "ایا ثابتول د ویډیو کیفیت کموي؟", a: "زوم وړوکی دی، او ویډیو د اصلي اندازې سره تر 4K پورې ایستلای شئ. که غواړئ ډېره برخه وساتئ، سپک وټاکئ." },
          { q: "ایا د ویډیو ثابتوونکی وړیا دی؟", a: "هو. ثابتول وړیا دي، پرته له واټرمارک، حساب او د خروجي حد، لکه د AngCut نورې برخې." },
          { q: "ایا ثابتول بېرته لغوه کېدای شي؟", a: "هو. د «ثابتول» لاندې «بند یې کړئ» یا Ctrl+Z کېکاږئ. کلیپ خپل پخواني حالت ته ورګرځي." },
        ],
        guide: [
          {
            title: "ثابتول کله مرسته کوي او کله نه",
            paragraphs: [
              "ثابتول په هغو کلیپونو کې ښه کار کوي چې کمره لړزېږي خو صحنه پخپله روښانه ده: په سړک کې تګ، په کنسرټ کې موبایل، د یوې خونې یا محصول د لاس شاټ. AngCut د ټول انځور خوځښت اندازه کوي او د هغه چټکه او لړزانده برخه لرې کوي.",
              "د خوځښت تتوالی نه شي سمولای. که یو چوکاټ د کمرې د خوځښت له امله تت شوی وي، هغه تتوالی پاتې کېږي. کله چې د انځور ډېره برخه پخپله خوځېږي، لکه اوبه یا ګڼه ګوڼه، نتیجه کمزورې وي. هلته سپکه کچه ښه ښکاري.",
            ],
          },
          {
            title: "سپک، منځنی که پیاوړی: څنګه یې وټاکو",
            paragraphs: [
              "هره کچه د کمرې لاره نوره هم نرموي او د څنډو د پټولو لپاره لږ نور زوم کوي. سپک د لاس د وړې لړزې لپاره دی، منځنی د ډېرو لاسي ویډیوګانو لپاره، او پیاوړی د تګ او ډېرو لړزانده ویډیوګانو لپاره.",
              "څرنګه چې AngCut د کلیپ په اړه زده کړې شیان په یاد ساتي، د کچې بدلول سمدستي دي. کلیپ پلې کړئ، بله کچه وازمویئ، او هغه وساتئ چې انځور ارام وي او لا هم کافي برخه ولرئ.",
            ],
          },
        ],
      },
      fa: {
        navTitle: "لرزش‌گیری ویدیو",
        title: "لرزش‌گیری آنلاین ویدیو، اصلاح ویدیوی لرزان",
        description: "لرزش ویدیوی موبایل را در مرورگر بگیرید. کم، متوسط یا زیاد را انتخاب کنید، حرکت‌های نرم حفظ می‌شود، خروجی MP4 بدون واترمارک. رایگان و بدون آپلود.",
        eyebrow: "لرزش‌گیر ویدیو",
        h1: "لرزش ویدیو را آنلاین بگیرید",
        intro: "AngCut لرزش دوربین دستی را نرم می‌کند و حرکت‌هایی را که خواسته‌اید نگه می‌دارد. همه چیز در مرورگر شما انجام می‌شود و ویدیو هرگز آپلود نمی‌شود.",
        cta: "لرزش‌گیری ویدیو",
        steps: [
          { title: "کلیپ را اضافه کنید", body: "ویدیوی لرزان را روی پیش‌نمایش بیندازید. AngCut آن را انتخاب می‌کند و Smart tools را در سمت راست باز می‌کند." },
          { title: "شدت را انتخاب کنید", body: "زیر «لرزش‌گیری»، کم، متوسط یا زیاد را انتخاب کنید و دکمه‌ی «لرزش‌گیری» را بزنید. برای هر دقیقه ویدیو چند ثانیه طول می‌کشد." },
          { title: "بررسی و خروجی", body: "کلیپ را پخش کنید. شدت دیگری را فوری امتحان کنید، سپس MP4 بدون واترمارک بگیرید." },
        ],
        features: [
          { icon: "vibrate", title: "لرزش می‌رود، حرکت می‌ماند", body: "تکان‌ها و لرزش‌های کوچک نرم می‌شوند. پن آرام و راه رفتن باقی می‌ماند، پس ویدیو طبیعی به نظر می‌رسد." },
          { icon: "sliders", title: "سه شدت", body: "کم حدود ۶٪، متوسط ۱۰٪ و زیاد ۱۶٪ زوم می‌کند. هر وقت بخواهید بدون انتظار عوضش کنید." },
          { icon: "film", title: "کات‌های داخل کلیپ", body: "اگر کلیپ چند نما داشته باشد، هر نما جداگانه نرم می‌شود و یک کات بقیه را خراب نمی‌کند." },
          { icon: "lock", title: "چیزی آپلود نمی‌شود", body: "حرکت در مرورگر شما اندازه‌گیری می‌شود. بدون دانلود، بدون حساب، و ویدیو روی دستگاه شما می‌ماند." },
          { icon: "download", title: "همان نتیجه در خروجی", body: "آنچه در پیش‌نمایش می‌بینید همان خروجی است، بدون لبه‌ی سیاه، تا 4K." },
        ],
        tips: [
          "اول ابتدا و انتهای اضافه را ببرید: هرچه بقیه آرام‌تر باشد، زوم کمتری لازم است.",
          "با متوسط شروع کنید. زیاد را فقط برای نماهای راه رفتن یا دویدن بگذارید، چون بیشتر زوم می‌کند.",
          "یک نمای پیوسته بهترین نتیجه را می‌دهد. در ویدیوی ویرایش‌شده هر کلیپ را جدا لرزش‌گیری کنید.",
          "قبل از لرزش‌گیری، پخش معکوس و حذف پس‌زمینه را روی کلیپ خاموش کنید.",
        ],
        faqs: [
          { q: "AngCut چطور لرزش ویدیو را می‌گیرد؟", a: "حرکت کل تصویر را از فریمی به فریم دیگر دنبال می‌کند، لرزش را پیدا می‌کند و تصویر را کمی برخلاف آن جابه‌جا و زوم می‌کند. حرکت‌های نرم دوربین حفظ می‌شوند." },
          { q: "چرا ویدیوی لرزش‌گیری‌شده کمی زوم‌شده است؟", a: "برای پنهان کردن لبه‌هایی که با حذف لرزش حرکت می‌کنند، AngCut کمی زوم می‌کند: کم ۶٪، متوسط ۱۰٪ و زیاد ۱۶٪." },
          { q: "می‌توانم ویدیوی موبایل را لرزش‌گیری کنم؟", a: "بله. AngCut را در مرورگر موبایل یا کامپیوتر باز کنید، کلیپ را اضافه کنید و لرزش‌گیری را بزنید. ویدیوهایی که هنگام راه رفتن گرفته شده‌اند هدف اصلی آن هستند." },
          { q: "آیا لرزش‌گیری کیفیت ویدیو را کم می‌کند؟", a: "زوم کوچک است و می‌توانید با اندازه‌ی اصلی تا 4K خروجی بگیرید. برای حفظ بیشترین بخش تصویر، کم را انتخاب کنید." },
          { q: "آیا لرزش‌گیر ویدیو رایگان است؟", a: "بله. لرزش‌گیری مثل بقیه‌ی AngCut رایگان است، بدون واترمارک، بدون حساب و بدون محدودیت خروجی." },
          { q: "آیا می‌توانم لرزش‌گیری را برگردانم؟", a: "بله. زیر «لرزش‌گیری» خاموش کردن را بزنید یا Ctrl+Z. کلیپ به حالت قبل برمی‌گردد." },
        ],
        guide: [
          {
            title: "لرزش‌گیری کی کمک می‌کند و کی نه",
            paragraphs: [
              "لرزش‌گیری روی کلیپ‌هایی بهترین نتیجه را دارد که دوربین می‌لرزد ولی صحنه واضح است: راه رفتن در خیابان، موبایل در کنسرت، نمای دستی از یک اتاق یا محصول. AngCut حرکت کل تصویر را می‌سنجد و بخش سریع و لرزان آن را حذف می‌کند.",
              "تاری حرکتی را نمی‌تواند درست کند. اگر فریمی به خاطر حرکت دوربین تار شده باشد، آن تاری می‌ماند. وقتی بیشتر تصویر خودش حرکت می‌کند، مثل آب یا جمعیت، نتیجه ضعیف‌تر است و شدت کم معمولاً بهتر است.",
            ],
          },
          {
            title: "کم، متوسط یا زیاد: کدام را انتخاب کنم",
            paragraphs: [
              "هر شدت مسیر دوربین را بیشتر نرم می‌کند و برای پنهان کردن لبه‌ها کمی بیشتر زوم می‌کند. کم برای لرزش کوچک دست است، متوسط برای بیشتر ویدیوهای دستی، و زیاد برای راه رفتن و ویدیوهای خیلی لرزان.",
              "چون AngCut آنچه را درباره‌ی کلیپ یاد گرفته نگه می‌دارد، عوض کردن شدت فوری است. کلیپ را پخش کنید، شدت دیگری را امتحان کنید و آن را نگه دارید که تصویر آرام است و هنوز بخش کافی از کادر را دارید.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "text-to-speech-video",
    tool: "text-to-speech",
    icon: "audio-lines",
    updated: "2026-12-06",
    related: ["voice-over-video", "auto-subtitle-generator", "slideshow-maker", "free-music-for-videos", "add-text-to-video"],
    copy: {
      en: {
        navTitle: "Text to speech",
        title: "Text to Speech for Videos, Free AI Voice Over",
        description: "Turn typed English into a natural voice over for your video. 4 voices, speed control, made in your browser and added to the timeline. Free, no sign-up.",
        eyebrow: "AI voice over",
        h1: "Turn text into a voice over for your video",
        intro: "Type what you want said, pick a voice, and AngCut reads it aloud and puts the speech on your timeline. The voice is made in your browser, so your text is never sent anywhere.",
        cta: "Make a voice over",
        steps: [
          { title: "Type your script", body: "In the Audio panel, under Voice from text, type or paste up to 3,000 characters of English." },
          { title: "Pick a voice and speed", body: "Choose Heart or Michael (American), Emma or George (British), and a speed from 0.7x to 1.4x." },
          { title: "Make it and edit", body: "Press Make voice. The speech lands at the playhead as an audio clip. Add your video, photos, captions and music around it." },
        ],
        features: [
          { icon: "audio-lines", title: "Natural voices", body: "A modern neural voice model reads with real pauses and stress, not the flat robot voice of old text to speech." },
          { icon: "mic", title: "4 voices, 2 accents", body: "Two American and two British voices, female and male, so the voice fits your brand or video." },
          { icon: "gauge", title: "Set the pace", body: "Slow it to 0.7x for a calm explainer or speed it up to 1.4x for a quick social clip." },
          { icon: "type", title: "Reads numbers right", body: "Prices, years, dates, percentages and sizes like 1080p or 4K are read the way a person would say them." },
          { icon: "lock", title: "Private and offline", body: "The voice model downloads once (96 MB) and then works offline. Your script never leaves your device." },
          { icon: "captions", title: "Captions in one click", body: "Run Auto captions on the voice to get timed captions that match it word for word." },
        ],
        tips: [
          "Write the way you speak: short sentences sound more natural than long ones.",
          "Full stops make longer pauses than commas. Use them to give the listener time.",
          "If a name sounds wrong, spell it the way it sounds, for example \"Ahmad\" as \"Ah-mad\".",
          "Make the voice first, then cut your video to it: it's easier than fitting speech to finished cuts.",
          "Select the background music and use Lower under speech, so the voice stays clear.",
        ],
        faqs: [
          { q: "Which languages can the text to speech read?", a: "English only for now, with American and British voices. Pashto and Dari voices are not available yet." },
          { q: "Can I use the AI voice in YouTube or commercial videos?", a: "Yes. The voice model is open source under the Apache 2.0 licence, and the speech you make is yours to use in any video." },
          { q: "How long can the text be?", a: "Up to 3,000 characters at a time, about 3 to 4 minutes of speech. For longer scripts, make it in parts." },
          { q: "Is my text uploaded to a server?", a: "No. The voice is made by a model running in your browser. Your text and the speech stay on your device." },
          { q: "Why does the first voice take longer?", a: "The first time, your browser downloads the voice model once (96 MB). After that it starts in seconds and works without internet." },
          { q: "Can I change the voice after it's made?", a: "Press Ctrl+Z to remove the clip, pick another voice or speed, and press Make voice again." },
        ],
        guide: [
          {
            title: "When a text to speech voice over makes sense",
            paragraphs: [
              "A typed voice over is quick when you don't have a quiet room, a good microphone or the time to record many takes. It suits product videos, tutorials, slideshows, social clips with a short message, and drafts you want to time before recording your own voice.",
              "For a personal story or a video where people expect to hear you, your own voice still connects better. You can record it right in AngCut with Record a voice over, and use the typed voice only where it fits.",
            ],
          },
          {
            title: "How to write a script that sounds natural",
            paragraphs: [
              "Keep sentences short and put one idea in each. Read it aloud once before you make the voice: if you run out of breath, the sentence is too long. Spell out anything unusual, and avoid symbols the voice might skip.",
              "Plan one sentence per shot or photo. Then each image starts with its sentence, and the video feels edited to the voice rather than the other way round.",
            ],
          },
          {
            title: "Finish it: captions, music and export",
            paragraphs: [
              "Many people watch with the sound off, so add captions: Auto captions writes them from the voice with every word timed. Add a free track from Free music and sounds under it, lower the music under speech, and export an MP4 with no watermark.",
            ],
          },
        ],
      },
      ps: {
        navTitle: "متن په غږ",
        title: "د ویډیو لپاره متن په غږ، وړیا AI غږ",
        description: "ټایپ شوی انګلیسي متن د خپلې ویډیو لپاره په طبیعي غږ واړوئ. ۴ غږونه، د سرعت کنټرول، په براوزر کې جوړ او ټایم‌لاین ته ورزیات. وړیا، پرته له ثبت‌نامه.",
        eyebrow: "AI غږ",
        h1: "متن د خپلې ویډیو لپاره په غږ واړوئ",
        intro: "هغه څه ولیکئ چې ویل یې غواړئ، غږ وټاکئ، او AngCut یې په لوړ غږ لولي او ټایم‌لاین ته یې ورزیاتوي. غږ ستاسو په براوزر کې جوړېږي، نو متن مو چېرته نه لېږل کېږي.",
        cta: "غږ جوړ کړئ",
        steps: [
          { title: "خپل متن ولیکئ", body: "د غږ په پینل کې، د «له متن غږ» لاندې، تر ۳۰۰۰ تورو انګلیسي متن ولیکئ یا یې ورسره ونښلوئ." },
          { title: "غږ او سرعت وټاکئ", body: "هارټ یا مایکل (امریکايي)، ایما یا جورج (برتانوي)، او له 0.7x تر 1.4x سرعت وټاکئ." },
          { title: "جوړ او اېډیټ یې کړئ", body: "«غږ جوړ کړئ» کېکاږئ. غږ د پلې‌هېډ پر ځای د غږ کلیپ په توګه راځي. شاوخوا یې ویډیو، انځورونه، کپشن او موسیقي ورزیات کړئ." },
        ],
        features: [
          { icon: "audio-lines", title: "طبیعي غږونه", body: "نوی عصبي غږ ماډل له ریښتیني ځنډ او ټینګار سره لولي، نه د زاړه رباټي غږ په څېر." },
          { icon: "mic", title: "۴ غږونه، ۲ لهجې", body: "دوه امریکايي او دوه برتانوي غږونه، ښځینه او نارینه، چې ستاسو ویډیو ته برابر وي." },
          { icon: "gauge", title: "سرعت برابر کړئ", body: "د ارامې تشریح لپاره یې 0.7x ته ورو کړئ یا د ټولنیزې ویډیو لپاره 1.4x ته چټک." },
          { icon: "type", title: "شمېرې سمې لولي", body: "بیې، کلونه، نېټې، سلنې او اندازې لکه 1080p یا 4K داسې لوستل کېږي لکه انسان یې چې وايي." },
          { icon: "lock", title: "خصوصي او آفلاین", body: "غږ ماډل یو ځل ښکته کېږي (96 MB) او بیا پرته له انټرنېټه کار کوي. متن مو له وسیلې نه وځي." },
        ],
        tips: [
          "لکه څنګه چې خبرې کوئ هماغسې ولیکئ: لنډې جملې تر اوږدو ډېرې طبیعي ښکاري.",
          "ټکی تر کامې اوږده وقفه جوړوي. اورېدونکي ته د وخت ورکولو لپاره یې وکاروئ.",
          "که یو نوم ناسم واورېدل شو، هغسې یې ولیکئ لکه څنګه چې ویل کېږي.",
          "لومړی غږ جوړ کړئ، بیا ویډیو ورسره برابره کړئ: دا تر دې اسانه ده چې غږ پای ته رسېدلو کټونو ته برابر کړئ.",
        ],
        faqs: [
          { q: "متن په غږ کومې ژبې لوستلای شي؟", a: "اوس مهال یوازې انګلیسي، له امریکايي او برتانوي غږونو سره. پښتو او دري غږونه لا نشته." },
          { q: "ایا AI غږ په یوټیوب یا سوداګریزو ویډیوګانو کې کارولای شم؟", a: "هو. غږ ماډل د Apache 2.0 جواز لاندې خلاصه سرچینه ده، او جوړ شوی غږ ستاسو دی چې په هر ویډیو کې یې وکاروئ." },
          { q: "متن څومره اوږد کېدای شي؟", a: "په یو ځل تر ۳۰۰۰ تورو، شاوخوا ۳ تر ۴ دقیقې غږ. د اوږدو متنونو لپاره یې په برخو کې جوړ کړئ." },
          { q: "ایا زما متن سرور ته اپلوډېږي؟", a: "نه. غږ ستاسو په براوزر کې د یو ماډل له لارې جوړېږي. متن او غږ ستاسو پر وسیله پاتې کېږي." },
          { q: "لومړی غږ ولې ډېر وخت نیسي؟", a: "لومړی ځل ستاسو براوزر غږ ماډل یو ځل ښکته کوي (96 MB). وروسته په څو ثانیو کې پیلېږي او پرته له انټرنېټه کار کوي." },
        ],
        guide: [
          {
            title: "متن په غږ کله ګټور دی",
            paragraphs: [
              "ټایپ شوی غږ هغه وخت چټک دی چې ارامه خونه، ښه مایکروفون یا د ډېرو ثبتونو وخت نه لرئ. د محصول ویډیوګانو، لارښوونو، سلایډشو او لنډو ټولنیزو ویډیوګانو لپاره ښه دی.",
              "د شخصي کیسې یا هغې ویډیو لپاره چې خلک ستاسو غږ اورېدل غواړي، خپل غږ لا هم ښه اړیکه جوړوي. هغه هم په AngCut کې په «غږ ثبت کړئ» سره ثبتولای شئ.",
            ],
          },
          {
            title: "داسې متن څنګه ولیکو چې طبیعي ښکاري",
            paragraphs: [
              "جملې لنډې وساتئ او په هره یوه کې یو فکر کېږدئ. د غږ له جوړولو مخکې یو ځل یې په لوړ غږ ولولئ: که ساه مو بنده شي، جمله اوږده ده. ناببره کلمې ښکاره ولیکئ.",
              "د هر شاټ یا انځور لپاره یوه جمله پلان کړئ. بیا هر انځور له خپلې جملې سره پیلېږي، او ویډیو داسې ښکاري لکه د غږ سره چې اېډیټ شوې وي.",
            ],
          },
        ],
      },
      fa: {
        navTitle: "تبدیل متن به گفتار",
        title: "تبدیل متن به گفتار برای ویدیو، گویندگی رایگان",
        description: "متن انگلیسی تایپ‌شده را به گویندگی طبیعی برای ویدیو تبدیل کنید. ۴ صدا، تنظیم سرعت، ساخته‌شده در مرورگر و افزوده به تایم‌لاین. رایگان و بدون ثبت‌نام.",
        eyebrow: "گویندگی با هوش مصنوعی",
        h1: "متن را به گویندگی ویدیو تبدیل کنید",
        intro: "آنچه می‌خواهید گفته شود را بنویسید، یک صدا انتخاب کنید و AngCut آن را بلند می‌خواند و روی تایم‌لاین می‌گذارد. صدا در مرورگر شما ساخته می‌شود و متن شما جایی فرستاده نمی‌شود.",
        cta: "ساختن گویندگی",
        steps: [
          { title: "متن را بنویسید", body: "در پنل صدا، زیر «صدا از متن»، تا ۳۰۰۰ نویسه متن انگلیسی بنویسید یا بچسبانید." },
          { title: "صدا و سرعت را انتخاب کنید", body: "هارت یا مایکل (امریکایی)، اِما یا جورج (بریتانیایی) و سرعتی از 0.7x تا 1.4x را انتخاب کنید." },
          { title: "بسازید و ویرایش کنید", body: "«ساختن صدا» را بزنید. صدا در جای نشانگر پخش به شکل کلیپ صوتی می‌آید. ویدیو، عکس، زیرنویس و موسیقی را کنارش بگذارید." },
        ],
        features: [
          { icon: "audio-lines", title: "صداهای طبیعی", body: "یک مدل صوتی عصبی جدید با مکث و تأکید واقعی می‌خواند، نه مثل صدای رباتی قدیمی." },
          { icon: "mic", title: "۴ صدا، ۲ لهجه", body: "دو صدای امریکایی و دو صدای بریتانیایی، زن و مرد، تا صدا به ویدیوی شما بخورد." },
          { icon: "gauge", title: "سرعت را تنظیم کنید", body: "برای توضیح آرام تا 0.7x کندش کنید یا برای کلیپ کوتاه شبکه‌های اجتماعی تا 1.4x تندش کنید." },
          { icon: "type", title: "عددها را درست می‌خواند", body: "قیمت، سال، تاریخ، درصد و اندازه‌هایی مثل 1080p یا 4K همان‌طور خوانده می‌شوند که یک انسان می‌گوید." },
          { icon: "lock", title: "خصوصی و آفلاین", body: "مدل صدا یک بار دانلود می‌شود (96 MB) و بعد بدون انترنت کار می‌کند. متن شما از دستگاه بیرون نمی‌رود." },
        ],
        tips: [
          "همان‌طور بنویسید که حرف می‌زنید: جمله‌های کوتاه طبیعی‌تر از جمله‌های بلند شنیده می‌شوند.",
          "نقطه مکث بلندتری از ویرگول می‌سازد. از آن برای فرصت دادن به شنونده استفاده کنید.",
          "اگر نامی اشتباه خوانده شد، آن را همان‌طور که تلفظ می‌شود بنویسید.",
          "اول صدا را بسازید، بعد ویدیو را با آن هماهنگ کنید: این از جا دادن صدا در کات‌های تمام‌شده آسان‌تر است.",
        ],
        faqs: [
          { q: "تبدیل متن به گفتار چه زبان‌هایی را می‌خواند؟", a: "فعلاً فقط انگلیسی، با صداهای امریکایی و بریتانیایی. صدای پشتو و دری هنوز موجود نیست." },
          { q: "می‌توانم صدای هوش مصنوعی را در یوتیوب یا ویدیوی تجاری استفاده کنم؟", a: "بله. مدل صدا متن‌باز با مجوز Apache 2.0 است و گفتاری که می‌سازید مال شماست تا در هر ویدیویی استفاده کنید." },
          { q: "متن چقدر می‌تواند طولانی باشد؟", a: "هر بار تا ۳۰۰۰ نویسه، حدود ۳ تا ۴ دقیقه گفتار. متن‌های طولانی‌تر را در چند بخش بسازید." },
          { q: "آیا متن من به سرور آپلود می‌شود؟", a: "خیر. صدا با مدلی ساخته می‌شود که در مرورگر شما اجرا می‌شود. متن و گفتار روی دستگاه شما می‌مانند." },
          { q: "چرا اولین صدا بیشتر طول می‌کشد؟", a: "بار اول مرورگر مدل صدا را یک بار دانلود می‌کند (96 MB). بعد از آن در چند ثانیه شروع می‌شود و بدون انترنت کار می‌کند." },
        ],
        guide: [
          {
            title: "گویندگی با متن کی به کار می‌آید",
            paragraphs: [
              "گویندگی تایپی وقتی سریع است که اتاق ساکت، میکروفون خوب یا وقت ضبط چندباره ندارید. برای ویدیوی محصول، آموزش، اسلایدشو و کلیپ‌های کوتاه شبکه‌های اجتماعی مناسب است.",
              "برای داستان شخصی یا ویدیویی که مردم انتظار دارند صدای خودتان را بشنوند، صدای خودتان هنوز ارتباط بهتری می‌سازد. آن را هم می‌توانید در AngCut با ضبط گویندگی بگیرید.",
            ],
          },
          {
            title: "چطور متنی بنویسیم که طبیعی شنیده شود",
            paragraphs: [
              "جمله‌ها را کوتاه نگه دارید و در هر کدام یک فکر بگذارید. قبل از ساختن صدا یک بار بلند بخوانید: اگر نفس کم آوردید، جمله طولانی است. کلمات غیرعادی را واضح بنویسید.",
              "برای هر نما یا عکس یک جمله در نظر بگیرید. آن وقت هر تصویر با جمله‌ی خودش شروع می‌شود و ویدیو انگار با صدا ویرایش شده است.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "motion-tracking-video",
    tool: "motion-track",
    icon: "crosshair",
    updated: "2026-12-06",
    related: ["blur-face-in-video", "blur-video", "add-text-to-video", "keyframe-animation", "stabilize-video"],
    copy: {
      en: {
        navTitle: "Motion tracking",
        title: "Motion Tracking Video Editor Online, Free",
        description: "Make a blur, text or sticker follow a moving face, car or sign in your video. Draw a box once and AngCut tracks it. Free, in your browser, no upload.",
        eyebrow: "Motion tracking",
        h1: "Make text, stickers or a blur follow motion",
        intro: "Draw a box around something that moves and AngCut follows it through the clip. A blur, a text or a sticker moves with it, frame by frame. Your video stays on your device.",
        cta: "Track motion",
        steps: [
          { title: "Add your clip", body: "Drop your video on the preview. AngCut selects it and shows Follow motion in Smart tools." },
          { title: "Draw a box", body: "Put the playhead where the object is clear, pick Blur, Text or Sticker, press Draw a box to follow and drag a box around it." },
          { title: "Check and export", body: "Play the clip. Type your text or pick an emoji in the panel on the right, then export an MP4." },
        ],
        features: [
          { icon: "crosshair", title: "Follows what you pick", body: "A face, a car, a number plate, a ball or a product. Draw a snug box once and AngCut follows it to the end of the clip." },
          { icon: "droplets", title: "Blur anything that moves", body: "Hide a passer-by, a licence plate or a screen. The blur is an ellipse that moves and resizes with the object." },
          { icon: "type", title: "Labels that stick", body: "Put a name above a player or a price next to a product, and it stays next to it as it moves." },
          { icon: "sparkles", title: "Stickers that move", body: "Pin an emoji to a face or an object, and it moves and grows with it." },
          { icon: "spline", title: "Edit it as keyframes", body: "The movement is saved as keyframes you can adjust, so you can fix any frame by hand." },
          { icon: "lock", title: "Runs in your browser", body: "Tracking happens on your device. No download, no account and no upload." },
        ],
        tips: [
          "Draw the box tight around something with clear detail, like a face or a logo. A plain wall is hard to follow.",
          "Start where the object is sharp and in full view, not half hidden.",
          "If the video cuts to another shot, tracking stops there. Move the playhead and draw a new box.",
          "To hide every face in a clip at once, use Blur faces instead: it finds them for you.",
        ],
        faqs: [
          { q: "What is motion tracking in video editing?", a: "It means following an object as it moves through the frames, so something you add, such as text, a sticker or a blur, moves along with it." },
          { q: "Can I blur a moving car or licence plate?", a: "Yes. Choose Blur, draw a box around the plate or car, and the blur follows it. Play it through to check before you share." },
          { q: "What happens when the object leaves the picture?", a: "AngCut stops following it and tells you how many seconds it tracked. Move the playhead to where it comes back and draw a new box." },
          { q: "Does motion tracking work on phone videos?", a: "Yes. It works on any video AngCut can open, including vertical phone clips, in the browser on a computer or a phone." },
          { q: "Can I change the text after tracking?", a: "Yes. Select the text layer and type your own words or change the font and colour in the panel on the right. It keeps following the object." },
        ],
        guide: [
          {
            title: "Three common uses for motion tracking",
            paragraphs: [
              "Privacy: blur a stranger who walks through your shot, a licence plate, a house number or a screen with private details. The blur moves and resizes as the object comes closer or moves away.",
              "Labels and callouts: put a name over a player in a sports clip, a price next to a product in a shop video, or an arrow on the thing you're talking about. Stickers work the same way, for a fun emoji on a pet or a face.",
            ],
          },
          {
            title: "How to get a clean track",
            paragraphs: [
              "AngCut follows the pattern inside your box. Choose a moment where the object is sharp, fully in view and not covered, and draw the box snugly around it. Something with clear detail, like a face, a logo or a number plate, is easier to follow than a plain surface.",
              "Tracking runs from the playhead to the end of the clip. If it loses the object, it says how far it got. Draw a new box there to continue, or fix a frame by moving the layer: the movement is stored as keyframes.",
            ],
          },
        ],
      },
      ps: {
        navTitle: "د حرکت تعقیب",
        title: "د ویډیو د حرکت تعقیب آنلاین، وړیا",
        description: "تت، متن یا سټیکر په ویډیو کې د یو خوځنده مخ، موټر یا نښې پسې روان کړئ. یو ځل چوکاټ رسم کړئ او AngCut یې تعقیبوي. وړیا، په براوزر کې، اپلوډ نشته.",
        eyebrow: "د حرکت تعقیب",
        h1: "متن، سټیکر یا تت د حرکت پسې روان کړئ",
        intro: "د یو خوځنده شي شاوخوا چوکاټ رسم کړئ او AngCut یې په ټول کلیپ کې تعقیبوي. تت، متن یا سټیکر چوکاټ په چوکاټ ورسره خوځېږي. ویډیو مو ستاسو پر وسیله پاتې کېږي.",
        cta: "حرکت تعقیب کړئ",
        steps: [
          { title: "کلیپ ورزیات کړئ", body: "خپله ویډیو پر پریویو پرېږدئ. AngCut یې ټاکي او په Smart tools کې «د حرکت تعقیب» ښيي." },
          { title: "چوکاټ رسم کړئ", body: "پلې‌هېډ هلته کېږدئ چې شی ښه ښکاري، تت، متن یا سټیکر وټاکئ، «د تعقیب لپاره چوکاټ رسم کړئ» کېکاږئ او شاوخوا یې چوکاټ راکاږئ." },
          { title: "وګورئ او ویې باسئ", body: "کلیپ پلې کړئ. ښي خوا خپل متن ولیکئ یا ایموجي وټاکئ، بیا MP4 ویې باسئ." },
        ],
        features: [
          { icon: "crosshair", title: "هغه تعقیبوي چې تاسو یې ټاکئ", body: "مخ، موټر، نمبر پلېټ، توپ یا محصول. یو ځل ښه چوکاټ رسم کړئ او AngCut یې د کلیپ تر پایه تعقیبوي." },
          { icon: "droplets", title: "هر خوځنده شی تت کړئ", body: "یو لاروی، نمبر پلېټ یا سکرین پټ کړئ. تت له شي سره خوځېږي او اندازه یې بدلېږي." },
          { icon: "type", title: "نښلېدونکي لیبلونه", body: "د لوبغاړي پر سر نوم یا د محصول تر څنګ بیه کېږدئ، او له هغه سره پاتې کېږي." },
          { icon: "spline", title: "د کي‌فرېم په توګه اېډیټ", body: "خوځښت د کي‌فرېمونو په توګه ساتل کېږي، نو هر چوکاټ په لاس سمولای شئ." },
          { icon: "lock", title: "په براوزر کې چلېږي", body: "تعقیب ستاسو پر وسیله کېږي. نه ډاونلوډ، نه حساب، نه اپلوډ." },
        ],
        tips: [
          "چوکاټ د روښانه جزیاتو لرونکي شي، لکه مخ یا لوګو، شاوخوا تنګ رسم کړئ. ساده دېوال تعقیبول ستونزمن دي.",
          "له هغه ځایه پیل وکړئ چې شی روښانه او بشپړ ښکاري.",
          "که ویډیو بل شاټ ته کټ شي، تعقیب هلته درېږي. پلې‌هېډ وخوځوئ او نوی چوکاټ رسم کړئ.",
          "د ټولو مخونو د یو ځل پټولو لپاره «د مخونو تتول» وکاروئ: هغه یې پخپله پیدا کوي.",
        ],
        faqs: [
          { q: "په ویډیو اېډیټ کې د حرکت تعقیب څه دی؟", a: "دا د یو شي تعقیب دی چې په چوکاټونو کې خوځېږي، ترڅو هغه څه چې تاسو یې ورزیاتوئ، لکه متن، سټیکر یا تت، ورسره وخوځېږي." },
          { q: "ایا خوځنده موټر یا نمبر پلېټ تتولای شم؟", a: "هو. تت وټاکئ، د پلېټ یا موټر شاوخوا چوکاټ رسم کړئ، او تت یې تعقیبوي. د شریکولو مخکې یې وګورئ." },
          { q: "کله چې شی له انځوره ووځي څه کېږي؟", a: "AngCut یې تعقیب دروي او درته وايي چې څو ثانیې یې تعقیب کړ. پلې‌هېډ هلته یوسئ چې بېرته راځي او نوی چوکاټ رسم کړئ." },
          { q: "ایا د حرکت تعقیب د موبایل په ویډیوګانو کار کوي؟", a: "هو. په هره ویډیو چې AngCut یې خلاصولای شي کار کوي، عمودي ویډیوګانې هم، په کمپیوټر یا موبایل براوزر کې." },
          { q: "ایا له تعقیب وروسته متن بدلولای شم؟", a: "هو. د متن لایه وټاکئ او ښي خوا خپلې کلمې ولیکئ یا فونټ او رنګ بدل کړئ. شی لا هم تعقیبوي." },
        ],
        guide: [
          {
            title: "د حرکت تعقیب درې عامې کارونې",
            paragraphs: [
              "محرمیت: هغه ناپېژندل شوی سړی چې ستاسو له شاټ تېرېږي، نمبر پلېټ، د کور شمېره یا یو سکرین چې شخصي معلومات لري تت کړئ. تت د شي له نږدې کېدو یا لرې کېدو سره خوځېږي او اندازه یې بدلېږي.",
              "لیبلونه: د سپورټ په کلیپ کې د لوبغاړي پر سر نوم، د هټۍ په ویډیو کې د محصول تر څنګ بیه، یا هغه شي ته غشی چې تاسو یې په اړه خبرې کوئ. سټیکرونه هم همداسې کار کوي.",
            ],
          },
          {
            title: "ښه تعقیب څنګه ترلاسه کړو",
            paragraphs: [
              "AngCut ستاسو د چوکاټ دننه بڼه تعقیبوي. هغه شېبه وټاکئ چې شی روښانه، بشپړ او پټ نه وي، او چوکاټ یې شاوخوا تنګ رسم کړئ. د روښانه جزیاتو لرونکي شیان، لکه مخ یا لوګو، اسانه تعقیبېږي.",
              "تعقیب له پلې‌هېډ څخه د کلیپ تر پایه پورې ځي. که شی ورک شي، درته وايي چې تر کومه ځایه رسېدلی. هلته نوی چوکاټ رسم کړئ، یا لایه وخوځوئ: خوځښت د کي‌فرېمونو په توګه ساتل کېږي.",
            ],
          },
        ],
      },
      fa: {
        navTitle: "ردیابی حرکت",
        title: "ردیابی حرکت در ویدیو، آنلاین و رایگان",
        description: "تاری، متن یا استیکر را به دنبال چهره، ماشین یا تابلوی متحرک در ویدیو بفرستید. یک بار کادر بکشید و AngCut آن را دنبال می‌کند. رایگان، در مرورگر، بدون آپلود.",
        eyebrow: "ردیابی حرکت",
        h1: "متن، استیکر یا تاری را به دنبال حرکت بفرستید",
        intro: "دور چیزی که حرکت می‌کند کادر بکشید و AngCut آن را در طول کلیپ دنبال می‌کند. تاری، متن یا استیکر فریم به فریم با آن حرکت می‌کند. ویدیو روی دستگاه شما می‌ماند.",
        cta: "ردیابی حرکت",
        steps: [
          { title: "کلیپ را اضافه کنید", body: "ویدیو را روی پیش‌نمایش بیندازید. AngCut آن را انتخاب می‌کند و «دنبال کردن حرکت» را در Smart tools نشان می‌دهد." },
          { title: "کادر بکشید", body: "نشانگر پخش را جایی بگذارید که آن چیز واضح است، تار، متن یا استیکر را انتخاب کنید، «برای دنبال کردن کادر بکشید» را بزنید و دورش کادر بکشید." },
          { title: "بررسی و خروجی", body: "کلیپ را پخش کنید. متن خود را بنویسید یا ایموجی را در پنل سمت راست انتخاب کنید، سپس MP4 بگیرید." },
        ],
        features: [
          { icon: "crosshair", title: "همان چیزی که انتخاب می‌کنید", body: "چهره، ماشین، پلاک، توپ یا محصول. یک بار کادری دقیق بکشید و AngCut آن را تا پایان کلیپ دنبال می‌کند." },
          { icon: "droplets", title: "هر چیز متحرکی را تار کنید", body: "رهگذر، پلاک یا صفحه‌ای را پنهان کنید. تاری با آن چیز حرکت می‌کند و اندازه‌اش عوض می‌شود." },
          { icon: "type", title: "برچسب‌هایی که می‌چسبند", body: "نامی بالای سر بازیکن یا قیمتی کنار محصول بگذارید و با آن جابه‌جا شود." },
          { icon: "spline", title: "ویرایش به شکل کی‌فریم", body: "حرکت به صورت کی‌فریم ذخیره می‌شود، پس می‌توانید هر فریم را با دست درست کنید." },
          { icon: "lock", title: "در مرورگر اجرا می‌شود", body: "ردیابی روی دستگاه شما انجام می‌شود. بدون دانلود، بدون حساب و بدون آپلود." },
        ],
        tips: [
          "کادر را دقیق دور چیزی با جزئیات واضح، مثل چهره یا لوگو، بکشید. دیوار ساده سخت دنبال می‌شود.",
          "از جایی شروع کنید که آن چیز واضح و کامل دیده می‌شود.",
          "اگر ویدیو به نمای دیگری کات شود، ردیابی آنجا می‌ایستد. نشانگر پخش را جابه‌جا کنید و کادر تازه بکشید.",
          "برای پنهان کردن همه‌ی چهره‌ها با هم، از «تار کردن چهره‌ها» استفاده کنید: خودش آن‌ها را پیدا می‌کند.",
        ],
        faqs: [
          { q: "ردیابی حرکت در ویرایش ویدیو یعنی چه؟", a: "یعنی دنبال کردن چیزی که در فریم‌ها حرکت می‌کند، تا آنچه اضافه می‌کنید، مثل متن، استیکر یا تاری، همراه آن حرکت کند." },
          { q: "می‌توانم ماشین یا پلاک متحرک را تار کنم؟", a: "بله. تار را انتخاب کنید، دور پلاک یا ماشین کادر بکشید و تاری آن را دنبال می‌کند. قبل از اشتراک، یک بار کامل ببینید." },
          { q: "وقتی آن چیز از تصویر بیرون برود چه می‌شود؟", a: "AngCut دنبال کردن را متوقف می‌کند و می‌گوید چند ثانیه آن را دنبال کرده است. نشانگر پخش را جایی ببرید که برمی‌گردد و کادر تازه بکشید." },
          { q: "آیا ردیابی حرکت روی ویدیوی موبایل کار می‌کند؟", a: "بله. روی هر ویدیویی که AngCut باز کند کار می‌کند، از جمله ویدیوی عمودی، در مرورگر کامپیوتر یا موبایل." },
          { q: "می‌توانم بعد از ردیابی متن را عوض کنم؟", a: "بله. لایه‌ی متن را انتخاب کنید و در پنل سمت راست کلمات خود را بنویسید یا فونت و رنگ را عوض کنید. همچنان دنبال می‌کند." },
        ],
        guide: [
          {
            title: "سه کاربرد رایج ردیابی حرکت",
            paragraphs: [
              "حریم خصوصی: غریبه‌ای که از نمای شما رد می‌شود، پلاک ماشین، شماره‌ی خانه یا صفحه‌ای با اطلاعات خصوصی را تار کنید. تاری با نزدیک یا دور شدن آن چیز حرکت می‌کند و اندازه‌اش تغییر می‌کند.",
              "برچسب‌ها: نام بازیکن در کلیپ ورزشی، قیمت کنار محصول در ویدیوی فروشگاه، یا فلشی روی چیزی که درباره‌اش حرف می‌زنید. استیکرها هم همین‌طور کار می‌کنند.",
            ],
          },
          {
            title: "چطور ردیابی تمیزی بگیریم",
            paragraphs: [
              "AngCut الگوی داخل کادر شما را دنبال می‌کند. لحظه‌ای را انتخاب کنید که آن چیز واضح، کامل و بدون پوشش است و کادر را دقیق دورش بکشید. چیزهایی با جزئیات واضح، مثل چهره یا لوگو، آسان‌تر دنبال می‌شوند.",
              "ردیابی از نشانگر پخش تا پایان کلیپ ادامه دارد. اگر آن چیز گم شود، می‌گوید تا کجا رسیده است. آنجا کادر تازه بکشید یا لایه را جابه‌جا کنید: حرکت به صورت کی‌فریم ذخیره می‌شود.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "free-music-for-videos",
    tool: "free-music",
    icon: "music",
    updated: "2026-12-06",
    related: ["add-music-to-video", "sound-effects-for-video", "slideshow-maker", "text-to-speech-video", "tiktok-video-editor"],
    copy: {
      en: {
        navTitle: "Free music",
        title: "Free Music for Videos, Royalty Free",
        description: "Add free, royalty-free background music to your video: 6 tracks from upbeat to cinematic, made by AngCut. Use them anywhere, even monetised, no credit.",
        eyebrow: "Royalty-free music",
        h1: "Free background music for your videos",
        intro: "Pick a track, hear it, and add it under your video in one click. Every track is made by AngCut, so you can use it in any video, including monetised ones, with no credit needed.",
        cta: "Add free music",
        steps: [
          { title: "Open the music", body: "AngCut opens the Audio panel at Free music and sounds. Add your video or photos too." },
          { title: "Listen and pick", body: "Press play next to a track to hear it. Each one has a mood, a length and its tempo in BPM." },
          { title: "Add, fit and export", body: "Press + to add it at the playhead. Trim it to your video, add a fade out, then export an MP4." },
        ],
        features: [
          { icon: "music", title: "6 moods", body: "Upbeat pop, lo-fi, calm, cinematic, bright and hip-hop: the moods most short videos need." },
          { icon: "shield", title: "Royalty free, no credit", body: "Made by AngCut, free to use in personal, work and monetised videos on YouTube, TikTok or Instagram." },
          { icon: "timer", title: "Built for edits", body: "About a minute each, with a gentle start and a fade at the end, so they fit the start and end of a video." },
          { icon: "repeat", title: "Loop and cut to the beat", body: "Loop a track for a longer video, or use Beats to cut your clips in time with the music." },
          { icon: "volume", title: "Sits under a voice", body: "Lower under speech dips the music whenever someone talks, so voices stay clear." },
          { icon: "lock", title: "Nothing to download", body: "Tracks are made in your browser when you add them. No account, no sign-up." },
        ],
        tips: [
          "Pick the music before you cut: the tempo shows how fast the edit can move.",
          "For talking videos, choose a calm track and use Lower under speech on it.",
          "Set a 2-second Fade out at the end so the music doesn't stop abruptly.",
          "Use Beats on the track to put a marker on every beat, then cut on them.",
        ],
        faqs: [
          { q: "Is this music really free to use on YouTube?", a: "Yes. AngCut made every track itself, so there is no licence to buy and no Content ID claim from a music label. You can use it in monetised videos without credit." },
          { q: "What kinds of music are included?", a: "Six tracks: Sunny Steps (upbeat), Late Night (lo-fi), Calm Waters (calm), Big Moment (cinematic), Clean Slate (bright) and Street Pulse (hip-hop)." },
          { q: "How long are the tracks?", a: "About one minute each, with an intro and a fade-out ending. Loop a track or join two for longer videos." },
          { q: "Can I still use my own music?", a: "Yes. Press Add audio in the Audio panel to add any MP3, WAV or other audio file. Use music you have the rights to." },
          { q: "Do I need to credit AngCut?", a: "No credit is needed. If you'd like to, a link to video.angyza.com is always welcome." },
        ],
        guide: [
          {
            title: "How to choose background music for a video",
            paragraphs: [
              "Start from the feeling you want people to have. Upbeat pop with a steady kick suits product launches and travel clips. Lo-fi and calm tracks sit well under talking and tutorials. A cinematic track gives weight to a reveal, a trailer or a big moment.",
              "Then look at the tempo. A faster track (110 BPM and up) pairs with quick cuts; a slower one (70 to 90 BPM) gives each shot time to breathe. Matching your cuts to the beat makes even a simple edit feel professional.",
            ],
          },
          {
            title: "Why royalty-free music matters",
            paragraphs: [
              "Using a popular song without a licence can get your video muted, blocked or demonetised. Many free music sites still ask for a credit line or limit commercial use. AngCut's tracks are made by AngCut, so they come with permission to use them in any video, also for work and on monetised channels, with no credit needed.",
            ],
          },
        ],
      },
      ps: {
        navTitle: "وړیا موسیقي",
        title: "د ویډیوګانو لپاره وړیا موسیقي، بې حقه",
        description: "خپلې ویډیو ته وړیا، بې حقه شالیدي موسیقي ورزیاته کړئ: ۶ ټریکونه، له خوشاله تر سینمايي، د AngCut جوړ. هر چېرته یې وکاروئ، پیسې ګټونکي چینلونه هم.",
        eyebrow: "بې حقه موسیقي",
        h1: "ستاسو د ویډیوګانو لپاره وړیا شالیدي موسیقي",
        intro: "یو ټریک وټاکئ، ویې اورئ، او په یو کلیک یې د ویډیو لاندې ورزیات کړئ. هر ټریک د AngCut جوړ دی، نو په هر ویډیو کې یې کارولای شئ، پیسې ګټونکې هم، پرته له نوم یادولو.",
        cta: "وړیا موسیقي ورزیاته کړئ",
        steps: [
          { title: "موسیقي خلاصه کړئ", body: "AngCut د غږ پینل د «وړیا موسیقي او غږونه» برخې ته خلاصوي. خپله ویډیو یا انځورونه هم ورزیات کړئ." },
          { title: "واورئ او وټاکئ", body: "د ټریک تر څنګ پلې کېکاږئ. هر یو حالت، اوږدوالی او ټیمپو (BPM) لري." },
          { title: "ورزیات، برابر او ویې باسئ", body: "د پلې‌هېډ پر ځای د ورزیاتولو لپاره + کېکاږئ. ویډیو ته یې برابر کړئ، فیډ اوټ ورکړئ، بیا MP4 ویې باسئ." },
        ],
        features: [
          { icon: "music", title: "۶ حالتونه", body: "خوشاله، لو-فای، آرام، سینمايي، روښانه او هیپ-هاپ: هغه حالتونه چې ډېرې لنډې ویډیوګانې ورته اړتیا لري." },
          { icon: "shield", title: "بې حقه، د نوم یادولو اړتیا نشته", body: "د AngCut جوړ، په شخصي، کاري او پیسې ګټونکو ویډیوګانو کې وړیا." },
          { icon: "timer", title: "د اېډیټ لپاره جوړ", body: "هر یو شاوخوا یوه دقیقه، له نرم پیل او په پای کې له فیډ سره." },
          { icon: "volume", title: "د غږ لاندې ښه کېني", body: "«د خبرو لاندې ټیټ» هر وخت چې څوک خبرې کوي موسیقي ټیټوي." },
          { icon: "lock", title: "هېڅ ډاونلوډ نشته", body: "ټریکونه ستاسو په براوزر کې هغه وخت جوړېږي چې ورزیاتوئ یې. حساب نه غواړي." },
        ],
        tips: [
          "د کټ کولو مخکې موسیقي وټاکئ: ټیمپو ښيي چې اېډیټ څومره چټک کېدای شي.",
          "د خبرو ویډیوګانو لپاره آرام ټریک وټاکئ او «د خبرو لاندې ټیټ» پرې وکاروئ.",
          "په پای کې ۲ ثانیې فیډ اوټ کېږدئ چې موسیقي ناڅاپه ونه درېږي.",
        ],
        faqs: [
          { q: "ایا دا موسیقي واقعاً په یوټیوب کې وړیا ده؟", a: "هو. AngCut هر ټریک پخپله جوړ کړی، نو د اخیستلو جواز او د موسیقۍ شرکت ادعا نشته. په پیسې ګټونکو ویډیوګانو کې یې پرته له نوم یادولو کارولای شئ." },
          { q: "کوم ډول موسیقي شامله ده؟", a: "شپږ ټریکونه: لمریز ګامونه (خوشاله)، ناوخته شپه (لو-فای)، آرامې اوبه (آرام)، لویه شیبه (سینمايي)، پاکه پاڼه (روښانه) او د کوڅې ضربان (هیپ-هاپ)." },
          { q: "ټریکونه څومره اوږده دي؟", a: "هر یو شاوخوا یوه دقیقه، له پیل او فیډ اوټ پای سره. د اوږدو ویډیوګانو لپاره یې لوپ کړئ یا دوه یوځای کړئ." },
          { q: "ایا خپله موسیقي لا هم کارولای شم؟", a: "هو. د غږ په پینل کې «غږ ورزیات کړئ» کېکاږئ او هر MP3 یا WAV ورزیات کړئ. هغه موسیقي وکاروئ چې حق یې لرئ." },
          { q: "ایا د AngCut نوم یادول اړین دي؟", a: "نه. که وغواړئ، video.angyza.com ته لینک تل ښه راغلاست دی." },
        ],
        guide: [
          {
            title: "د ویډیو لپاره شالیدي موسیقي څنګه وټاکو",
            paragraphs: [
              "له هغه احساس پیل وکړئ چې غواړئ خلک یې ولري. خوشاله موسیقي د محصول پیل او سفر کلیپونو ته ښه ده. لو-فای او آرام ټریکونه د خبرو او لارښوونو لاندې ښه کېني. سینمايي ټریک لویې شېبې ته وزن ورکوي.",
              "بیا ټیمپو ته وګورئ. چټک ټریک (110 BPM او پورته) له چټکو کټونو سره ښه ځي؛ ورو ټریک (70 تر 90 BPM) هر شاټ ته وخت ورکوي. د کټونو برابرول له بیټ سره ساده اېډیټ هم مسلکي ښکاره کوي.",
            ],
          },
          {
            title: "بې حقه موسیقي ولې مهمه ده",
            paragraphs: [
              "د یوې مشهورې سندرې کارول پرته له جوازه کولای شي ستاسو ویډیو بې غږه، بنده یا له عاید پرته کړي. ډېری وړیا موسیقي سایټونه لا هم د نوم یادول غواړي. د AngCut ټریکونه د AngCut جوړ دي، نو په هر ویډیو کې یې د کارولو اجازه لرئ، پرته له نوم یادولو.",
            ],
          },
        ],
      },
      fa: {
        navTitle: "موسیقی رایگان",
        title: "موسیقی رایگان برای ویدیو، بدون حق امتیاز",
        description: "موسیقی پس‌زمینه‌ی رایگان و بدون حق امتیاز به ویدیو اضافه کنید: ۶ قطعه از شاد تا سینمایی، ساخته‌ی AngCut. همه جا استفاده کنید، حتی در کانال درآمدزا.",
        eyebrow: "موسیقی بدون حق امتیاز",
        h1: "موسیقی پس‌زمینه‌ی رایگان برای ویدیوهای شما",
        intro: "یک قطعه انتخاب کنید، بشنوید و با یک کلیک زیر ویدیو بگذارید. همه‌ی قطعه‌ها ساخته‌ی AngCut هستند، پس در هر ویدیویی، حتی درآمدزا، بدون ذکر نام استفاده کنید.",
        cta: "افزودن موسیقی رایگان",
        steps: [
          { title: "موسیقی را باز کنید", body: "AngCut پنل صدا را در بخش «موسیقی و صداهای رایگان» باز می‌کند. ویدیو یا عکس‌ها را هم اضافه کنید." },
          { title: "بشنوید و انتخاب کنید", body: "کنار هر قطعه پخش را بزنید. هر کدام حال‌وهوا، طول و تمپو (BPM) دارد." },
          { title: "افزودن، تنظیم و خروجی", body: "برای افزودن در جای نشانگر پخش + را بزنید. آن را با ویدیو هماهنگ کنید، محو شدن بگذارید و MP4 بگیرید." },
        ],
        features: [
          { icon: "music", title: "۶ حال‌وهوا", body: "شاد، لو-فای، آرام، سینمایی، روشن و هیپ‌هاپ: حال‌وهوایی که بیشتر ویدیوهای کوتاه لازم دارند." },
          { icon: "shield", title: "بدون حق امتیاز و ذکر نام", body: "ساخته‌ی AngCut، رایگان در ویدیوهای شخصی، کاری و درآمدزا." },
          { icon: "timer", title: "ساخته برای ویرایش", body: "هر کدام حدود یک دقیقه، با شروع نرم و محو شدن در پایان." },
          { icon: "volume", title: "زیر صدا جا می‌افتد", body: "«کم کردن زیر گفتار» هر وقت کسی حرف بزند موسیقی را پایین می‌آورد." },
          { icon: "lock", title: "دانلودی لازم نیست", body: "قطعه‌ها هنگام افزودن در مرورگر شما ساخته می‌شوند. بدون حساب." },
        ],
        tips: [
          "قبل از کات کردن موسیقی را انتخاب کنید: تمپو نشان می‌دهد ویرایش چقدر می‌تواند سریع باشد.",
          "برای ویدیوهای گفتاری قطعه‌ی آرام بگذارید و «کم کردن زیر گفتار» را رویش بزنید.",
          "در پایان ۲ ثانیه محو شدن بگذارید تا موسیقی ناگهان قطع نشود.",
        ],
        faqs: [
          { q: "آیا این موسیقی واقعاً در یوتیوب رایگان است؟", a: "بله. AngCut همه‌ی قطعه‌ها را خودش ساخته است، پس مجوزی برای خرید و ادعای شرکت موسیقی وجود ندارد. در ویدیوهای درآمدزا بدون ذکر نام استفاده کنید." },
          { q: "چه نوع موسیقی‌هایی هست؟", a: "شش قطعه: قدم‌های آفتابی (شاد)، نیمه‌شب (لو-فای)، آب‌های آرام (آرام)، لحظه‌ی بزرگ (سینمایی)، صفحه‌ی تازه (روشن) و نبض خیابان (هیپ‌هاپ)." },
          { q: "قطعه‌ها چقدر طول دارند؟", a: "هر کدام حدود یک دقیقه، با شروع و پایان محو شونده. برای ویدیوهای طولانی‌تر حلقه کنید یا دو قطعه را پشت هم بگذارید." },
          { q: "هنوز می‌توانم موسیقی خودم را بگذارم؟", a: "بله. در پنل صدا «افزودن صدا» را بزنید و هر MP3 یا WAV را اضافه کنید. از موسیقی‌ای استفاده کنید که حقش را دارید." },
          { q: "آیا باید نام AngCut را ذکر کنم؟", a: "خیر. اگر بخواهید، لینکی به video.angyza.com همیشه خوشایند است." },
        ],
        guide: [
          {
            title: "چطور موسیقی پس‌زمینه برای ویدیو انتخاب کنیم",
            paragraphs: [
              "از حسی شروع کنید که می‌خواهید مخاطب داشته باشد. موسیقی شاد برای معرفی محصول و کلیپ سفر مناسب است. لو-فای و قطعه‌های آرام زیر گفتار و آموزش خوب می‌نشینند. قطعه‌ی سینمایی به یک لحظه‌ی مهم وزن می‌دهد.",
              "بعد به تمپو نگاه کنید. قطعه‌ی سریع (110 BPM به بالا) با کات‌های تند جور است؛ قطعه‌ی آرام (70 تا 90 BPM) به هر نما فرصت می‌دهد. هماهنگ کردن کات‌ها با ضرب، حتی ویرایش ساده را حرفه‌ای نشان می‌دهد.",
            ],
          },
          {
            title: "چرا موسیقی بدون حق امتیاز مهم است",
            paragraphs: [
              "استفاده از آهنگ معروف بدون مجوز می‌تواند ویدیوی شما را بی‌صدا، مسدود یا بدون درآمد کند. بسیاری از سایت‌های موسیقی رایگان هنوز ذکر نام می‌خواهند. قطعه‌های AngCut ساخته‌ی خود AngCut هستند و اجازه‌ی استفاده در هر ویدیو را بدون ذکر نام دارند.",
            ],
          },
        ],
      },
    },
  },
  {
    slug: "sound-effects-for-video",
    tool: "sound-effects",
    icon: "bell",
    updated: "2026-12-06",
    related: ["free-music-for-videos", "add-music-to-video", "video-transitions", "tiktok-video-editor", "text-to-speech-video"],
    copy: {
      en: {
        navTitle: "Sound effects",
        title: "Free Sound Effects for Videos, Add Online",
        description: "Add free sound effects to your video: whoosh, pop, ding, riser, impact, typing and more. Hear them, add at the playhead, use anywhere with no credit.",
        eyebrow: "Free sound effects",
        h1: "Add free sound effects to your video",
        intro: "A whoosh on a transition, a pop on a title, a ding on a price. AngCut has 12 free sound effects you can hear and drop onto the timeline in a click, with no download and no credit needed.",
        cta: "Add sound effects",
        steps: [
          { title: "Add your video", body: "Drop your video on the preview. The Audio panel opens with the sound effects ready." },
          { title: "Place the playhead", body: "Move the playhead to the moment the sound should play: a cut, a title or a reveal." },
          { title: "Hear and add", body: "Press play to hear an effect and + to add it at the playhead. Drag it to fine-tune, then export." },
        ],
        features: [
          { icon: "bell", title: "12 effects", body: "Whoosh, Swish, Pop, Click, Ding, Chime, Riser, Impact, Glitch, Camera shutter, Typing and Success." },
          { icon: "film", title: "Made for edits", body: "Whooshes for transitions, pops for text, a riser before a reveal and an impact on it." },
          { icon: "shield", title: "Free to use anywhere", body: "Made by AngCut. Use them in personal, work and monetised videos, with no credit needed." },
          { icon: "volume", title: "Even loudness", body: "Every effect is set to the same level, so none jumps out louder than the others." },
          { icon: "lock", title: "Nothing to download", body: "Each sound is made in your browser when you add it." },
        ],
        tips: [
          "Put a Whoosh or Swish a few frames before a transition, so it peaks on the cut.",
          "A Riser into an Impact makes a strong reveal for a product or a title.",
          "Use effects sparingly: one on each key moment is stronger than one on every cut.",
          "Turn an effect down in the clip settings if it competes with a voice.",
        ],
        faqs: [
          { q: "Which sound effects are included?", a: "Twelve: Whoosh, Swish, Pop, Click, Ding, Chime, Riser, Impact, Glitch, Camera shutter, Typing and Success." },
          { q: "Can I use these sound effects in monetised videos?", a: "Yes. AngCut made them, so you can use them in any video, including monetised YouTube, TikTok and Instagram videos, without credit." },
          { q: "How do I line a sound effect up with a cut?", a: "Move the playhead to the cut and press + on the effect. Then drag the clip a few frames earlier if the sound should build into the cut." },
          { q: "Can I add my own sound effects?", a: "Yes. Press Add audio in the Audio panel to add any audio file, then place it like any other clip." },
          { q: "Why can't I hear the effect in my export?", a: "Check that the audio track isn't muted and the clip's volume isn't at 0%. Effects play wherever they sit on the timeline." },
        ],
        guide: [
          {
            title: "Where sound effects make a video better",
            paragraphs: [
              "Sound effects tell the viewer that something happened. A whoosh makes a transition feel intentional, a pop draws the eye to a title, a ding marks a price or a tick on a list, and typing sounds bring an on-screen text to life.",
              "In short social videos they also hold attention: a small sound on each key moment keeps the rhythm going, especially when people scroll with the sound on.",
            ],
          },
          {
            title: "Timing tips from editors",
            paragraphs: [
              "Most effects should peak exactly on the moment they belong to. Whooshes and risers build up, so start them a few frames to half a second before the cut. Pops, clicks and impacts hit at once, so put them right on it.",
              "Keep the level below your voice. Select the effect and lower its volume if it covers a word, or use Lower under speech on the music so the voice and the effects both stay clear.",
            ],
          },
        ],
      },
      ps: {
        navTitle: "غږیزې اغېزې",
        title: "د ویډیو لپاره وړیا غږیزې اغېزې، آنلاین",
        description: "خپلې ویډیو ته وړیا غږیزې اغېزې ورزیاتې کړئ: شپېلی، پوپ، ډینګ، پورته کېدونکی، ټکر، ټایپ او نور. واورئ، د پلې‌هېډ پر ځای ورزیاتې یې کړئ، پرته له نوم یادولو.",
        eyebrow: "وړیا غږیزې اغېزې",
        h1: "خپلې ویډیو ته وړیا غږیزې اغېزې ورزیاتې کړئ",
        intro: "په لېږد کې شپېلی، په سرلیک کې پوپ، په بیه کې ډینګ. AngCut ۱۲ وړیا غږیزې اغېزې لري چې په یو کلیک یې اورېدای او ټایم‌لاین ته ورزیاتولای شئ، پرته له ډاونلوډ او نوم یادولو.",
        cta: "غږیزې اغېزې ورزیاتې کړئ",
        steps: [
          { title: "ویډیو ورزیاته کړئ", body: "خپله ویډیو پر پریویو پرېږدئ. د غږ پینل له غږیزو اغېزو سره خلاصېږي." },
          { title: "پلې‌هېډ کېږدئ", body: "پلې‌هېډ هغې شېبې ته یوسئ چې غږ پکې پکار دی: کټ، سرلیک یا ښکاره کېدل." },
          { title: "واورئ او ورزیات کړئ", body: "د اورېدو لپاره پلې او د پلې‌هېډ پر ځای د ورزیاتولو لپاره + کېکاږئ. بیا یې برابر کړئ او ویې باسئ." },
        ],
        features: [
          { icon: "bell", title: "۱۲ اغېزې", body: "شپېلی، سوېش، پوپ، کلیک، ډینګ، زنګ، پورته کېدونکی، ټکر، ګلیچ، د کمرې شاټر، ټایپ کول او بریا." },
          { icon: "film", title: "د اېډیټ لپاره جوړې", body: "د لېږد لپاره شپېلی، د متن لپاره پوپ، د ښکاره کېدو مخکې پورته کېدونکی او پرې ټکر." },
          { icon: "shield", title: "هر چېرته وړیا", body: "د AngCut جوړې. په شخصي، کاري او پیسې ګټونکو ویډیوګانو کې یې پرته له نوم یادولو وکاروئ." },
          { icon: "lock", title: "ډاونلوډ نشته", body: "هر غږ ستاسو په براوزر کې هغه وخت جوړېږي چې ورزیاتوئ یې." },
        ],
        tips: [
          "شپېلی د لېږد څو چوکاټه مخکې کېږدئ، ترڅو په کټ کې خپل اوج ته ورسېږي.",
          "پورته کېدونکی او بیا ټکر د محصول یا سرلیک لپاره پیاوړی ښکاره کېدل جوړوي.",
          "اغېزې کمې وکاروئ: په هره مهمه شېبه یوه تر هر کټ پیاوړې ده.",
        ],
        faqs: [
          { q: "کومې غږیزې اغېزې شاملې دي؟", a: "دولس: شپېلی، سوېش، پوپ، کلیک، ډینګ، زنګ، پورته کېدونکی، ټکر، ګلیچ، د کمرې شاټر، ټایپ کول او بریا." },
          { q: "ایا دا غږیزې اغېزې په پیسې ګټونکو ویډیوګانو کې کارولای شم؟", a: "هو. AngCut جوړې کړې، نو په هر ویډیو کې یې کارولای شئ، پیسې ګټونکو یوټیوب، ټیک‌ټاک او انسټاګرام ویډیوګانو کې هم، پرته له نوم یادولو." },
          { q: "غږیزه اغېزه له کټ سره څنګه برابره کړم؟", a: "پلې‌هېډ کټ ته یوسئ او پر اغېزه + کېکاږئ. که غږ باید کټ ته ورو ورو ورسېږي، کلیپ څو چوکاټه مخکې کش کړئ." },
          { q: "ایا خپلې غږیزې اغېزې ورزیاتولای شم؟", a: "هو. د غږ په پینل کې «غږ ورزیات کړئ» کېکاږئ او هر غږیز فایل ورزیات کړئ." },
          { q: "ولې اغېزه په خروجي کې نه اورم؟", a: "وګورئ چې د غږ ټرېک بې غږه نه وي او د کلیپ غږ ۰٪ نه وي. اغېزې هر چېرته چې په ټایم‌لاین کې وي غږېږي." },
        ],
        guide: [
          {
            title: "غږیزې اغېزې ویډیو څنګه ښه کوي",
            paragraphs: [
              "غږیزې اغېزې لیدونکي ته وايي چې یو څه وشول. شپېلی لېږد قصدي ښکاره کوي، پوپ سترګې سرلیک ته راکاږي، ډینګ بیه یا د لیست یو ټکی په نښه کوي، او د ټایپ غږ پر سکرین متن ژوندی کوي.",
              "په لنډو ټولنیزو ویډیوګانو کې پام هم ساتي: په هره مهمه شېبه یو وړوکی غږ ریتم روان ساتي، په ځانګړي ډول کله چې خلک له غږ سره ویډیوګانې ګوري.",
            ],
          },
          {
            title: "د اېډیټرانو له خوا د وخت لارښوونې",
            paragraphs: [
              "ډېرې اغېزې باید په هماغه شېبه کې اوج ته ورسېږي چې ورپورې اړه لري. شپېلي او پورته کېدونکي ورو ورو لوړېږي، نو د کټ څو چوکاټه تر نیمې ثانیې مخکې یې پیل کړئ. پوپ، کلیک او ټکر سمدستي لګېږي، نو پر کټ یې کېږدئ.",
            ],
          },
        ],
      },
      fa: {
        navTitle: "افکت صوتی",
        title: "افکت صوتی رایگان برای ویدیو، آنلاین",
        description: "افکت‌های صوتی رایگان به ویدیو اضافه کنید: ووش، پاپ، دینگ، اوج‌گیر، ضربه، تایپ و بیشتر. بشنوید، در جای نشانگر پخش بگذارید و بدون ذکر نام استفاده کنید.",
        eyebrow: "افکت صوتی رایگان",
        h1: "افکت صوتی رایگان به ویدیو اضافه کنید",
        intro: "ووش روی گذار، پاپ روی عنوان، دینگ روی قیمت. AngCut ۱۲ افکت صوتی رایگان دارد که با یک کلیک می‌شنوید و روی تایم‌لاین می‌گذارید، بدون دانلود و بدون ذکر نام.",
        cta: "افزودن افکت صوتی",
        steps: [
          { title: "ویدیو را اضافه کنید", body: "ویدیو را روی پیش‌نمایش بیندازید. پنل صدا با افکت‌های صوتی آماده باز می‌شود." },
          { title: "نشانگر پخش را بگذارید", body: "نشانگر پخش را به لحظه‌ای ببرید که صدا باید پخش شود: کات، عنوان یا نمایش." },
          { title: "بشنوید و اضافه کنید", body: "برای شنیدن پخش و برای افزودن در جای نشانگر پخش + را بزنید. بعد تنظیم کنید و خروجی بگیرید." },
        ],
        features: [
          { icon: "bell", title: "۱۲ افکت", body: "ووش، سوییش، پاپ، کلیک، دینگ، زنگوله، اوج‌گیر، ضربه، گلیچ، شاتر دوربین، تایپ و موفقیت." },
          { icon: "film", title: "ساخته برای ویرایش", body: "ووش برای گذار، پاپ برای متن، اوج‌گیر قبل از نمایش و ضربه روی آن." },
          { icon: "shield", title: "همه جا رایگان", body: "ساخته‌ی AngCut. در ویدیوهای شخصی، کاری و درآمدزا بدون ذکر نام استفاده کنید." },
          { icon: "lock", title: "دانلودی لازم نیست", body: "هر صدا هنگام افزودن در مرورگر شما ساخته می‌شود." },
        ],
        tips: [
          "ووش را چند فریم قبل از گذار بگذارید تا روی کات به اوج برسد.",
          "اوج‌گیر و بعد ضربه، نمایش قوی‌ای برای محصول یا عنوان می‌سازد.",
          "افکت‌ها را کم به کار ببرید: یکی روی هر لحظه‌ی مهم قوی‌تر از یکی روی هر کات است.",
        ],
        faqs: [
          { q: "چه افکت‌های صوتی‌ای هست؟", a: "دوازده افکت: ووش، سوییش، پاپ، کلیک، دینگ، زنگوله، اوج‌گیر، ضربه، گلیچ، شاتر دوربین، تایپ و موفقیت." },
          { q: "می‌توانم این افکت‌ها را در ویدیوی درآمدزا استفاده کنم؟", a: "بله. AngCut آن‌ها را ساخته است، پس در هر ویدیویی، از جمله یوتیوب، تیک‌تاک و اینستاگرام درآمدزا، بدون ذکر نام استفاده کنید." },
          { q: "چطور افکت را با کات هماهنگ کنم؟", a: "نشانگر پخش را روی کات ببرید و روی افکت + را بزنید. اگر صدا باید تا کات اوج بگیرد، کلیپ را چند فریم جلوتر بکشید." },
          { q: "می‌توانم افکت‌های صوتی خودم را اضافه کنم؟", a: "بله. در پنل صدا «افزودن صدا» را بزنید و هر فایل صوتی را اضافه کنید." },
          { q: "چرا افکت را در خروجی نمی‌شنوم؟", a: "بررسی کنید که ترک صدا بی‌صدا نباشد و صدای کلیپ ۰٪ نباشد. افکت‌ها هر جای تایم‌لاین باشند پخش می‌شوند." },
        ],
        guide: [
          {
            title: "افکت صوتی کجا ویدیو را بهتر می‌کند",
            paragraphs: [
              "افکت صوتی به بیننده می‌گوید اتفاقی افتاد. ووش گذار را عمدی نشان می‌دهد، پاپ چشم را به عنوان می‌کشد، دینگ قیمت یا یک مورد از فهرست را مشخص می‌کند و صدای تایپ متن روی صفحه را زنده می‌کند.",
              "در ویدیوهای کوتاه شبکه‌های اجتماعی توجه را هم نگه می‌دارد: صدای کوچکی روی هر لحظه‌ی مهم ریتم را ادامه می‌دهد، مخصوصاً وقتی مردم با صدا ویدیو می‌بینند.",
            ],
          },
          {
            title: "نکته‌های زمان‌بندی از تدوینگرها",
            paragraphs: [
              "بیشتر افکت‌ها باید دقیقاً روی همان لحظه به اوج برسند. ووش و اوج‌گیر کم‌کم بالا می‌روند، پس آن‌ها را چند فریم تا نیم ثانیه قبل از کات شروع کنید. پاپ، کلیک و ضربه فوری می‌زنند، پس دقیقاً روی کات بگذارید.",
            ],
          },
        ],
      },
    },
  },
];
