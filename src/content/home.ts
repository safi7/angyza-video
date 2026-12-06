import type { HomeCopy, Locale } from "./types.ts";

/** Home page copy (/, /ps, /fa). Main keyword: "free online video editor". Checked by scripts/check-content.mjs. */
export const HOME: Record<Locale, HomeCopy> = {
  en: {
    title: "Free Online Video Editor, No Watermark | AngCut",
    description:
      "AngCut is a free online video editor that runs in your browser. Trim, cut, merge, add text and music, then export MP4 with no watermark and no upload.",
    eyebrow: "Free online video editor",
    h1: "Free online video editor with no watermark",
    intro:
      "Edit videos in your browser with a real timeline. Cut, join, resize for TikTok or YouTube, add text and music, and export MP4. No account, and your files never leave your device.",
    cta: "Open the editor",
    secondaryCta: "See all tools",
    badges: ["Free", "No watermark", "Files stay on your device"],
    featuresTitle: "Everything you need for everyday edits",
    featuresIntro: "AngCut is a full timeline editor, not a one-button converter. Here is what you can do today.",
    features: [
      {
        icon: "layers",
        title: "Timeline with many tracks",
        body: "Stack video, image, text and audio tracks. Trim from either edge, split at the playhead, ripple delete, copy and paste, with snapping and frame-by-frame steps.",
      },
      {
        icon: "ratio",
        title: "Sizes for every platform",
        body: "Presets for YouTube 16:9, TikTok and Reels 9:16, square 1:1 and Instagram 4:5, or your own size. Export from 480p up to 4K at 24 to 60 fps.",
      },
      {
        icon: "type",
        title: "Text and titles",
        body: "16 free fonts with outline, shadow and a background box. Start from the title, subtitle, caption or lower label preset.",
      },
      {
        icon: "music",
        title: "Music and sound",
        body: "Add your own MP3, WAV or M4A files, or pick from a small set of free music and sound effects made by AngCut. Set volume up to 400%, fade in and out, and turn typed English into a voice over.",
      },
      {
        icon: "palette",
        title: "Colour and filters",
        body: "Adjust brightness, contrast, saturation, exposure, temperature and more, pick one of 31 filters or import a .cube LUT, and add effects such as blur, glow and VHS.",
      },
      {
        icon: "film",
        title: "Transitions and motion",
        body: "46 transitions, keyframes with easing on every setting, speed ramps, reverse and animation presets for clips and text. Slow zoom brings still photos to life.",
      },
      {
        icon: "file-down",
        title: "Export the way you need",
        body: "MP4 or WebM video, a GIF, audio only as MP3, WAV, M4A or OGG, or a PNG or JPG of one frame. Set a target size to compress.",
      },
      {
        icon: "sparkles",
        title: "Smart tools on your device",
        body: "Stabilize shaky phone video, make a blur, text or sticker follow a moving object, add auto subtitles and blur faces. The models run in your browser.",
      },
      {
        icon: "shield",
        title: "Private by design",
        body: "AngCut reads and processes your files in the browser. Nothing is uploaded to a server, so your videos stay yours.",
      },
    ],
    toolsTitle: "Pick a task",
    toolsIntro: "Each tool opens the editor with the right panel ready, so you can start with the job you came for.",
    stepsTitle: "Edit a video in 3 steps",
    steps: [
      {
        title: "Add your files",
        body: "Drag videos, photos and audio into the editor, or pick them from your computer. MP4, MOV, WebM and MKV work when your browser can play them.",
      },
      {
        title: "Edit on the timeline",
        body: "Put clips in order, trim the ends, add text and music, and choose the canvas size for where you will post.",
      },
      {
        title: "Export and download",
        body: "Pick MP4, WebM, GIF or audio, choose the quality, and download the file. There is no watermark and no export limit.",
      },
    ],
    platformsTitle: "Made for the places you post",
    platformsIntro:
      "Start with the right shape for YouTube, TikTok, Instagram Reels, YouTube Shorts, Facebook, LinkedIn or Pinterest, and change it any time.",
    privacyTitle: "Your files stay on your device",
    privacyBody:
      "Most online editors upload your video before you can touch it. AngCut works the other way: the editing and exporting happen in your browser, on your own computer.",
    privacyPoints: [
      "Videos, audio and images are never uploaded.",
      "Projects save in your browser's private storage on this device, so they reopen after a reload.",
      "Delete a project and its copies of your files are deleted too.",
      "No account is needed to edit or export.",
    ],
    faqTitle: "Questions about AngCut",
    faqs: [
      {
        q: "Is AngCut really a free online video editor?",
        a: "Yes. Editing and exporting are free, with no watermark, no trial period and no limit on how many videos you export.",
      },
      {
        q: "Will my exported video have a watermark?",
        a: "No. AngCut never adds a logo or text to your video. What you see in the preview is what you download.",
      },
      {
        q: "Do I need to sign up or install anything?",
        a: "No. Open the editor in your browser and start. There is nothing to install and no account needed to edit.",
      },
      {
        q: "Where do my videos go when I use AngCut?",
        a: "Nowhere. They are read and processed in your browser. To reopen a project after a reload, AngCut keeps a copy in your browser's storage on this device, and deleting the project deletes it.",
      },
      {
        q: "Which browsers and devices does AngCut work on?",
        a: "Recent Chrome, Edge, Safari 17+ and Firefox 130+. It works on computers, phones and tablets: on a phone, a tab bar under the timeline opens each panel in a sheet. For long or very precise timeline work, a bigger screen is still easier.",
      },
      {
        q: "Is there a limit on video length or file size?",
        a: "AngCut sets no limit. The practical limit is your computer's memory and the free space your browser can use, so very long 4K projects need a stronger machine.",
      },
      {
        q: "Which file formats can I import and export?",
        a: "Import MP4, MOV, WebM and MKV video, animated GIFs (they become video clips), common audio formats and PNG, JPG, WebP, SVG and HEIC images. Export MP4, WebM, GIF, MP3, WAV, M4A, OGG, PNG or JPG.",
      },
      {
        q: "Can I use AngCut in Pashto or Dari?",
        a: "Yes. The editor and these pages are in English, Pashto and Dari. Switch the language from the menu at any time.",
      },
      {
        q: "Does AngCut have free music and sound effects?",
        a: "Yes. The Audio panel has 6 short music tracks and 12 sound effects made by AngCut. They are free to use in any video, also for work and monetised channels, with no credit needed.",
      },
    ],
    ctaTitle: "Ready to edit your video?",
    ctaBody: "Open AngCut, add your files and export a clean MP4. It is free and nothing leaves your computer.",
  },

  // Needs native review before launch.
  ps: {
    title: "وړیا آنلاین ویډیو ایډیټر، پرته له واټرمارک | AngCut",
    description:
      "AngCut وړیا آنلاین ویډیو ایډیټر دی چې په براوزر کې کار کوي. ویډیو پرې کړئ، سره یې یو ځای کړئ، متن او موسیقي ورزیاته کړئ او پرته له واټرمارک MP4 واخلئ.",
    eyebrow: "وړیا آنلاین ویډیو ایډیټر",
    h1: "وړیا آنلاین ویډیو ایډیټر، پرته له واټرمارک",
    intro:
      "خپلې ویډیوګانې په براوزر کې د تایم‌لاین سره ایډیټ کړئ. پرې یې کړئ، سره یې ونښلوئ، د TikTok یا YouTube لپاره یې اندازه بدله کړئ، متن او موسیقي ورزیاته کړئ او MP4 ترې جوړ کړئ. حساب ته اړتیا نشته او فایلونه مو له خپل وسیلې نه وځي.",
    cta: "ایډیټر پرانیزئ",
    secondaryCta: "ټولې وسیلې وګورئ",
    badges: ["وړیا", "پرته له واټرمارک", "فایلونه مو په خپل وسیله کې پاتې کېږي"],
    featuresTitle: "د ورځنیو ایډیټونو لپاره هر څه",
    featuresIntro: "AngCut یوازې د یوې تڼۍ بدلوونکی نه دی، بشپړ تایم‌لاین ایډیټر دی. نن ورځ پکې دا کارونه کولی شئ.",
    features: [
      {
        icon: "layers",
        title: "تایم‌لاین له ډېرو ټریکونو سره",
        body: "د ویډیو، انځور، متن او غږ ټریکونه یو پر بل کېږدئ. کلیپ له هرې غاړې لنډ کړئ، د تایم‌لاین په نښه یې ووېشئ، تشه یې ډکه کړئ، کاپي او پېسټ یې کړئ.",
      },
      {
        icon: "ratio",
        title: "د هر پلیټفارم لپاره اندازه",
        body: "د YouTube لپاره 16:9، د TikTok او Reels لپاره 9:16، مربع 1:1 او د Instagram لپاره 4:5، یا خپله اندازه. له 480p نه تر 4K پورې، 24 تر 60 fps.",
      },
      {
        icon: "type",
        title: "متن او سرلیکونه",
        body: "16 وړیا فونټونه له څنډې، سیوري او شالید بکس سره. له سرلیک، فرعي سرلیک، کپشن یا لاندې لیبل له چمتو بڼې پیل وکړئ.",
      },
      {
        icon: "music",
        title: "موسیقي او غږ",
        body: "خپل MP3، WAV یا M4A فایلونه واچوئ، یا د AngCut له وړیا موسیقۍ او غږیزو اغېزو یو وټاکئ. غږ تر 400% پورې برابر کړئ، ورو پیل او پای ورکړئ، او ټایپ شوی انګلیسي متن په غږ واړوئ.",
      },
      {
        icon: "palette",
        title: "رنګ او فلټرونه",
        body: "روښانتیا، کنټراسټ، د رنګ زور، رڼا، تودوخه او نور برابر کړئ، له 31 فلټرونو یو وټاکئ یا ‎.cube LUT راوړئ، او اغېزې لکه تتوالی، ځلا او VHS ورزیاتې کړئ.",
      },
      {
        icon: "film",
        title: "ټرانزیشنونه او حرکت",
        body: "46 ټرانزیشنونه، په هر تنظیم کې کي‌فرېمونه، د سرعت تدریجي بدلون، شاته چلول او د کلیپ او متن چمتو حرکتونه. ورو زوم ولاړو انځورونو ته ژوند ورکوي.",
      },
      {
        icon: "file-down",
        title: "هر ډول خروجي",
        body: "MP4 یا WebM ویډیو، GIF، یوازې غږ په MP3، WAV، M4A یا OGG بڼه، یا د یوه چوکاټ PNG او JPG انځور. د کمپرس لپاره د فایل اندازه وټاکئ.",
      },
      {
        icon: "sparkles",
        title: "ستاسو په وسیله سمارټ وسایل",
        body: "لړزانده ویډیو ثابته کړئ، تت، متن یا سټیکر د خوځنده شي پسې بوځئ، اتومات سب‌ټایټل جوړ کړئ او مخونه تت کړئ. ماډلونه ستاسو په براوزر کې چلېږي.",
      },
      {
        icon: "shield",
        title: "ستاسو محرمیت خوندي دی",
        body: "AngCut ستاسو فایلونه په براوزر کې لولي او جوړوي. هېڅ شی سرور ته نه پورته کېږي.",
      },
    ],
    toolsTitle: "یو کار وټاکئ",
    toolsIntro: "هره وسیله ایډیټر د هماغه کار له چمتو پینل سره پرانیزي، نو سمدستي خپل کار پیل کولی شئ.",
    stepsTitle: "په 3 ګامونو کې ویډیو ایډیټ کړئ",
    steps: [
      {
        title: "فایلونه ورزیات کړئ",
        body: "ویډیوګانې، انځورونه او غږونه ایډیټر ته کش کړئ، یا یې له کمپیوټر نه وټاکئ. MP4، MOV، WebM او MKV هغه وخت کار کوي چې براوزر مو یې چلولی شي.",
      },
      {
        title: "په تایم‌لاین کې ایډیټ کړئ",
        body: "کلیپونه په ترتیب کېږدئ، سرونه یې لنډ کړئ، متن او موسیقي ورزیاته کړئ او د هغه ځای اندازه وټاکئ چې ویډیو پکې خپروئ.",
      },
      {
        title: "ایکسپورټ او ښکته یې کړئ",
        body: "MP4، WebM، GIF یا غږ وټاکئ، کیفیت یې وټاکئ او فایل ښکته کړئ. واټرمارک او د ایکسپورټ حد نشته.",
      },
    ],
    platformsTitle: "د هغو ځایونو لپاره چې ویډیو پکې خپروئ",
    platformsIntro:
      "د YouTube، TikTok، Instagram Reels، YouTube Shorts، Facebook، LinkedIn یا Pinterest لپاره له سمې اندازې پیل وکړئ او هر وخت یې بدلولی شئ.",
    privacyTitle: "فایلونه مو په خپل وسیله کې پاتې کېږي",
    privacyBody:
      "ډېری آنلاین ایډیټرونه لومړی ستاسو ویډیو پورته کوي. AngCut داسې نه کوي: ایډیټ او ایکسپورټ دواړه ستاسو په براوزر کې، ستاسو په خپل کمپیوټر کې ترسره کېږي.",
    privacyPoints: [
      "ویډیوګانې، غږونه او انځورونه هېڅکله نه پورته کېږي.",
      "پروژې په همدې وسیله کې د براوزر په خصوصي ځای کې ساتل کېږي، نو له ریلوډ وروسته بېرته پرانیستل کېږي.",
      "کله چې پروژه ړنګه کړئ، د فایلونو کاپي یې هم ړنګېږي.",
      "د ایډیټ او ایکسپورټ لپاره حساب ته اړتیا نشته.",
    ],
    faqTitle: "د AngCut په اړه پوښتنې",
    faqs: [
      {
        q: "ایا AngCut رښتیا وړیا آنلاین ویډیو ایډیټر دی؟",
        a: "هو. ایډیټ او ایکسپورټ وړیا دي، واټرمارک نشته، د ازمېښت موده نشته او د ویډیوګانو په شمېر کې هم حد نشته.",
      },
      {
        q: "ایا ایکسپورټ شوې ویډیو به واټرمارک ولري؟",
        a: "نه. AngCut ستاسو ویډیو ته هېڅ لوګو یا لیکنه نه ورزیاتوي. څه چې په مخکتنه کې وینئ، هماغه ښکته کوئ.",
      },
      {
        q: "ایا حساب جوړول یا کوم شی نصبول پکار دي؟",
        a: "نه. ایډیټر په براوزر کې پرانیزئ او پیل وکړئ. نصبولو ته اړتیا نشته او د ایډیټ لپاره حساب نه دی پکار.",
      },
      {
        q: "کله چې AngCut کاروم، ویډیوګانې مې چېرته ځي؟",
        a: "هېڅ ځای ته نه ځي. ستاسو په براوزر کې لوستل او جوړېږي. د دې لپاره چې پروژه له ریلوډ وروسته بېرته پرانیستل شي، AngCut یوه کاپي په همدې وسیله کې د براوزر په ځای کې ساتي، او د پروژې په ړنګولو سره ړنګېږي.",
      },
      {
        q: "AngCut په کومو براوزرونو او وسیلو کار کوي؟",
        a: "د Chrome، Edge، Safari 17+ او Firefox 130+ نوې نسخې. په کمپیوټر، ګرځنده تلیفون او ټابلیټ کار کوي: په تلیفون کې د ټایملاین لاندې یوه پټۍ هره برخه په یوه پاڼه کې پرانیزي. د اوږد یا ډېر دقیق ټایملاین کار لپاره لویه پرده لا اسانه ده.",
      },
      {
        q: "ایا د ویډیو په اوږدوالي یا د فایل په اندازه کې حد شته؟",
        a: "AngCut هېڅ حد نه ټاکي. اصلي حد ستاسو د کمپیوټر حافظه او د براوزر خالي ځای دی، نو ډېرې اوږدې 4K پروژې قوي کمپیوټر غواړي.",
      },
      {
        q: "کوم فایلونه راوړلی او ایکسپورټ کولی شم؟",
        a: "MP4، MOV، WebM او MKV ویډیو، متحرک GIF (په ویډیو کلیپ بدلېږي)، عام غږیز فایلونه او PNG، JPG، WebP، SVG او HEIC انځورونه راوړلی شئ. خروجي یې MP4، WebM، GIF، MP3، WAV، M4A، OGG، PNG یا JPG ده.",
      },
      {
        q: "ایا AngCut په پښتو یا دري کارولی شم؟",
        a: "هو. ایډیټر او دا پاڼې په انګلیسي، پښتو او دري دي. ژبه هر وخت له مینو نه بدلولی شئ.",
      },
      {
        q: "ایا AngCut وړیا موسیقي او غږیز اغېزې لري؟",
        a: "هو. د غږ پینل کې ۶ لنډې موسیقۍ او ۱۲ غږیز اغېزې شته چې AngCut جوړې کړې دي. په هره ویډیو کې یې وړیا کارولی شئ، تجارتي کار هم، او د نوم یادولو اړتیا نشته.",
      },
    ],
    ctaTitle: "خپله ویډیو ایډیټ کولو ته چمتو یاست؟",
    ctaBody: "AngCut پرانیزئ، فایلونه ورزیات کړئ او پاک MP4 ایکسپورټ کړئ. وړیا دی او هېڅ شی له کمپیوټر نه نه وځي.",
  },

  // Needs native review before launch.
  fa: {
    title: "ویرایشگر رایگان آنلاین ویدیو، بدون واترمارک | AngCut",
    description:
      "AngCut ویرایشگر رایگان آنلاین ویدیو است که در براوزر کار می‌کند. ویدیو را ببرید، یکجا کنید، متن و موسیقی بیفزایید و بدون واترمارک MP4 بگیرید.",
    eyebrow: "ویرایشگر رایگان آنلاین ویدیو",
    h1: "ویرایشگر رایگان آنلاین ویدیو، بدون واترمارک",
    intro:
      "ویدیوهای خود را در براوزر با تایم‌لاین ویرایش کنید. ببرید، یکجا کنید، اندازه را برای TikTok یا YouTube عوض کنید، متن و موسیقی بیفزایید و MP4 بگیرید. حساب لازم نیست و فایل‌ها از دستگاه شما بیرون نمی‌روند.",
    cta: "ویرایشگر را باز کنید",
    secondaryCta: "همه ابزارها را ببینید",
    badges: ["رایگان", "بدون واترمارک", "فایل‌ها در دستگاه خودتان می‌مانند"],
    featuresTitle: "هر چه برای ویرایش روزمره لازم دارید",
    featuresIntro: "AngCut فقط یک تبدیل‌کننده یک‌دکمه‌ای نیست، یک ویرایشگر کامل با تایم‌لاین است. امروز این کارها را می‌توانید.",
    features: [
      {
        icon: "layers",
        title: "تایم‌لاین با چند تراک",
        body: "تراک‌های ویدیو، عکس، متن و صدا را روی هم بگذارید. کلیپ را از هر دو سر کوتاه کنید، در نشانگر تایم‌لاین دو تکه کنید، جای خالی را ببندید و کاپی و پیست کنید.",
      },
      {
        icon: "ratio",
        title: "اندازه برای هر پلتفرم",
        body: "16:9 برای YouTube، 9:16 برای TikTok و Reels، مربع 1:1 و 4:5 برای Instagram، یا اندازه دلخواه. از 480p تا 4K، با 24 تا 60 fps.",
      },
      {
        icon: "type",
        title: "متن و عنوان",
        body: "16 فونت رایگان با حاشیه، سایه و کادر پس‌زمینه. از قالب آماده عنوان، زیرعنوان، کپشن یا برچسب پایین شروع کنید.",
      },
      {
        icon: "music",
        title: "موسیقی و صدا",
        body: "فایل‌های MP3، WAV یا M4A خود را بگذارید، یا از موسیقی و افکت‌های صوتی رایگان AngCut یکی را انتخاب کنید. صدا را تا 400% تنظیم کنید، آرام شروع و تمام کنید، و متن انگلیسی تایپ‌شده را به گفتار تبدیل کنید.",
      },
      {
        icon: "palette",
        title: "رنگ و فیلتر",
        body: "روشنی، کنتراست، غلظت رنگ، نوردهی، گرمی رنگ و بیشتر را تنظیم کنید، یکی از 31 فیلتر را بزنید یا یک LUT از نوع ‎.cube وارد کنید، و افکت‌هایی مانند تاری، درخشش و VHS بگذارید.",
      },
      {
        icon: "film",
        title: "ترانزیشن و حرکت",
        body: "46 ترانزیشن، کی‌فریم روی هر تنظیم، سرعت تدریجی، پخش برعکس و انیمیشن‌های آماده برای کلیپ و متن. زوم آرام به عکس‌های ثابت جان می‌دهد.",
      },
      {
        icon: "file-down",
        title: "خروجی به هر شکلی که لازم است",
        body: "ویدیوی MP4 یا WebM، GIF، فقط صدا به شکل MP3، WAV، M4A یا OGG، یا عکس PNG و JPG از یک فریم. برای فشرده‌سازی اندازه فایل را تعیین کنید.",
      },
      {
        icon: "sparkles",
        title: "ابزارهای هوشمند روی دستگاه شما",
        body: "ویدیوی لرزان گوشی را ثابت کنید، تاری، متن یا استیکر را دنبال یک چیز متحرک بفرستید، زیرنویس خودکار بسازید و چهره‌ها را تار کنید. مدل‌ها در مرورگر شما اجرا می‌شوند.",
      },
      {
        icon: "shield",
        title: "حریم شخصی شما حفظ است",
        body: "AngCut فایل‌های شما را در خود براوزر می‌خواند و پردازش می‌کند. هیچ چیزی به سرور بلند نمی‌شود.",
      },
    ],
    toolsTitle: "یک کار را انتخاب کنید",
    toolsIntro: "هر ابزار ویرایشگر را با پنل همان کار آماده باز می‌کند، تا مستقیم سر کار خود بروید.",
    stepsTitle: "ویرایش ویدیو در 3 قدم",
    steps: [
      {
        title: "فایل‌ها را بیفزایید",
        body: "ویدیو، عکس و صدا را به ویرایشگر بکشید، یا از کمپیوتر انتخاب کنید. MP4، MOV، WebM و MKV وقتی کار می‌کند که براوزر شما بتواند پخششان کند.",
      },
      {
        title: "روی تایم‌لاین ویرایش کنید",
        body: "کلیپ‌ها را به ترتیب بگذارید، سرهایشان را کوتاه کنید، متن و موسیقی بیفزایید و اندازه جایی را که نشر می‌کنید انتخاب کنید.",
      },
      {
        title: "خروجی بگیرید و دانلود کنید",
        body: "MP4، WebM، GIF یا صدا را انتخاب کنید، کیفیت را تعیین کنید و فایل را دانلود کنید. واترمارک و محدودیت خروجی ندارد.",
      },
    ],
    platformsTitle: "برای جاهایی که نشر می‌کنید",
    platformsIntro:
      "با اندازه درست برای YouTube، TikTok، Instagram Reels، YouTube Shorts، Facebook، LinkedIn یا Pinterest شروع کنید و هر وقت خواستید عوضش کنید.",
    privacyTitle: "فایل‌ها در دستگاه خودتان می‌مانند",
    privacyBody:
      "بیشتر ویرایشگرهای آنلاین اول ویدیوی شما را بلند می‌کنند. AngCut برعکس کار می‌کند: ویرایش و خروجی هر دو در براوزر، روی کمپیوتر خود شما انجام می‌شود.",
    privacyPoints: [
      "ویدیو، صدا و عکس هیچ وقت بلند نمی‌شود.",
      "پروژه‌ها در حافظه خصوصی براوزر روی همین دستگاه ذخیره می‌شوند و بعد از ریلود دوباره باز می‌شوند.",
      "وقتی پروژه را پاک کنید، کاپی فایل‌هایش هم پاک می‌شود.",
      "برای ویرایش و خروجی گرفتن حساب لازم نیست.",
    ],
    faqTitle: "پرسش‌ها درباره AngCut",
    faqs: [
      {
        q: "آیا AngCut واقعاً ویرایشگر رایگان آنلاین ویدیو است؟",
        a: "بله. ویرایش و خروجی رایگان است، واترمارک ندارد، دوره آزمایشی ندارد و برای تعداد ویدیوها هم محدودیتی نیست.",
      },
      {
        q: "آیا ویدیوی خروجی واترمارک دارد؟",
        a: "نه. AngCut هیچ نشان یا نوشته‌ای به ویدیوی شما نمی‌افزاید. هر چه در پیش‌نمایش می‌بینید، همان را دانلود می‌کنید.",
      },
      {
        q: "آیا باید حساب بسازم یا چیزی نصب کنم؟",
        a: "نه. ویرایشگر را در براوزر باز کنید و شروع کنید. نصب لازم نیست و برای ویرایش حساب نمی‌خواهد.",
      },
      {
        q: "وقتی از AngCut استفاده می‌کنم، ویدیوهایم کجا می‌روند؟",
        a: "هیچ جا. در براوزر شما خوانده و پردازش می‌شوند. برای این که پروژه بعد از ریلود باز شود، AngCut یک کاپی در حافظه براوزر روی همین دستگاه نگه می‌دارد و با پاک کردن پروژه پاک می‌شود.",
      },
      {
        q: "AngCut در کدام براوزرها و دستگاه‌ها کار می‌کند؟",
        a: "نسخه‌های تازه Chrome، Edge، Safari 17+ و Firefox 130+. روی کمپیوتر، موبایل و تبلت کار می‌کند: در موبایل یک نوار زیر تایم‌لاین هر پنل را در یک برگه باز می‌کند. برای کار طولانی یا خیلی دقیق روی تایم‌لاین، صفحه بزرگ‌تر هنوز آسان‌تر است.",
      },
      {
        q: "آیا برای طول ویدیو یا اندازه فایل محدودیتی هست؟",
        a: "AngCut محدودیتی نمی‌گذارد. محدودیت واقعی حافظه کمپیوتر شما و جای خالی براوزر است، پس پروژه‌های خیلی طولانی 4K کمپیوتر قوی‌تری می‌خواهند.",
      },
      {
        q: "کدام فایل‌ها را می‌توانم وارد کنم و خروجی بگیرم؟",
        a: "ویدیوی MP4، MOV، WebM و MKV، GIF متحرک (کلیپ ویدیویی می‌شود)، فایل‌های صوتی معمول و عکس‌های PNG، JPG، WebP، SVG و HEIC را وارد کنید. خروجی MP4، WebM، GIF، MP3، WAV، M4A، OGG، PNG یا JPG است.",
      },
      {
        q: "آیا می‌توانم AngCut را به پشتو یا دری استفاده کنم؟",
        a: "بله. ویرایشگر و این صفحه‌ها به انگلیسی، پشتو و دری هستند. زبان را هر وقت از منو عوض کنید.",
      },
      {
        q: "آیا AngCut موسیقی و افکت صوتی رایگان دارد؟",
        a: "بله. پنل صدا ۶ موسیقی کوتاه و ۱۲ افکت صوتی ساخته AngCut دارد. در هر ویدیویی رایگان قابل استفاده‌اند، حتی کار تجاری، و نیازی به ذکر نام نیست.",
      },
    ],
    ctaTitle: "آماده ویرایش ویدیوی خود هستید؟",
    ctaBody: "AngCut را باز کنید، فایل‌ها را بیفزایید و یک MP4 پاک خروجی بگیرید. رایگان است و هیچ چیز از کمپیوتر شما بیرون نمی‌رود.",
  },
};
