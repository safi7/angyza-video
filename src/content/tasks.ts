import { PHASE2_PAGES_A } from "./tasks-2a.ts";
import { PHASE2_PAGES_B } from "./tasks-2b.ts";
import { PHASE3_PAGES } from "./tasks-3.ts";
import { PHASE4_PAGES } from "./tasks-4.ts";
import type { TaskPage } from "./types.ts";

/**
 * Task landing pages (/trim-video, /ps/trim-video, /fa/trim-video...). Each opens the editor with one tool ready.
 * Ordered by expected search volume. Only claim features from docs/phase-1-features.md.
 * Checked by scripts/check-content.mjs.
 */
const PHASE1_PAGES: TaskPage[] = [
  {
    slug: "video-maker",
    tool: "edit",
    icon: "clapperboard",
    updated: "2026-12-06",
    related: ["merge-videos", "add-music-to-video", "add-text-to-video", "resize-video", "trim-video"],
    copy: {
      en: {
        navTitle: "Video maker",
        title: "Free Video Maker Online, No Watermark",
        description:
          "Make videos from photos, clips, text and music with AngCut, a free video maker in your browser. No watermark, no account, and your files are never uploaded.",
        eyebrow: "Free video maker",
        h1: "Free video maker for photos, clips and music",
        intro:
          "Put your photos, video clips, text and music on one timeline and export an MP4. AngCut runs in your browser, adds no watermark and never uploads your files.",
        cta: "Start making a video",
        steps: [
          {
            title: "Add your photos and clips",
            body: "Drag files into AngCut or pick them from your computer. MP4, MOV and WebM videos, JPG, PNG and HEIC photos, and MP3 or WAV audio all work.",
          },
          {
            title: "Arrange them and add text and music",
            body: "Drag clips onto the timeline in the order you want. Add a title from the Text panel, drop a song on an audio track and put a transition between clips.",
          },
          {
            title: "Export your video",
            body: "Pick MP4 or WebM, a resolution up to 4K and a quality setting, then export. The file saves to your device with no watermark.",
          },
        ],
        features: [
          {
            icon: "clapperboard",
            title: "Photos and clips together",
            body: "Mix video clips and still photos on several tracks. Give photos a slow zoom in or out so a slideshow doesn't feel static.",
          },
          {
            icon: "ratio",
            title: "A size for every platform",
            body: "Start from 16:9 for YouTube, 9:16 for TikTok, Reels and Shorts, 1:1 or 4:5 for Instagram, or set your own width and height.",
          },
          {
            icon: "type",
            title: "Text and titles",
            body: "16 free fonts with outline, shadow and a background box. Presets for a title, subtitle, caption and lower label.",
          },
          {
            icon: "layers",
            title: "Transitions and filters",
            body: "46 transitions such as cross dissolve, whip pan and light leak, plus 31 colour filters with an intensity slider.",
          },
          {
            icon: "music",
            title: "Music and sound",
            body: "Add several audio tracks, set the volume from 0 to 400% and fade music in and out.",
          },
        ],
        tips: [
          "Pick the canvas size before you start. Switching from 16:9 to 9:16 later means moving every clip again.",
          "For a photo slideshow, show each photo for 3 to 5 seconds and add a slow zoom in.",
          "Turn on snapping so clips line up without gaps, and use ripple delete to close the gap when you remove a clip.",
          "Press ? in the editor to see every keyboard shortcut.",
        ],
        faqs: [
          {
            q: "Is this video maker really free?",
            a: "Yes. AngCut is free to use, adds no watermark, has no export limits and doesn't ask you to make an account.",
          },
          {
            q: "Can I make a video from photos and music with the video maker?",
            a: "Yes. Add your photos, drag them onto the timeline, then drop an MP3 or other audio file on an audio track. Fade the music out at the end so it doesn't stop suddenly.",
          },
          {
            q: "Does the video maker upload my photos and clips?",
            a: "No. Your files are read and processed in your browser and stay on your device. To reopen a project after a reload, AngCut keeps a copy in the browser's private storage on that device. Deleting the project deletes that copy.",
          },
          {
            q: "Where are my video maker projects saved?",
            a: "In your browser, automatically. The Projects page lists your recent projects, and you can rename, duplicate or delete them. They are only on the device and browser you used.",
          },
          {
            q: "Can I use the video maker on my phone?",
            a: "Yes. AngCut works on phones and tablets: the tabs under the timeline open each panel in a sheet, and you can pinch to zoom the timeline. For long projects a bigger screen is still more comfortable.",
          },
          {
            q: "How long can a video made in the video maker be?",
            a: "AngCut sets no length or file size limit. The practical limit is your device's memory and the free space in browser storage, so long 4K projects need a stronger computer.",
          },
          {
            q: "Which formats can the video maker export?",
            a: "MP4 (H.264 and AAC) and WebM (VP9 and Opus), from 480p to 4K at 24 to 60 frames per second. You can also save a GIF, an audio file or a still frame as PNG or JPG.",
          },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو جوړوونکی",
        title: "وړیا ویډیو جوړوونکی، پرته له واټرمارک",
        description:
          "په AngCut کې له عکسونو، کلیپونو، متن او موسیقۍ څخه وړیا ویډیو جوړه کړئ. واټرمارک نه لري، حساب ته اړتیا نشته او ستاسو فایلونه نه اپلوډ کېږي.",
        eyebrow: "وړیا ویډیو جوړوونکی",
        h1: "د عکسونو، کلیپونو او موسیقۍ لپاره وړیا ویډیو جوړوونکی",
        intro:
          "خپل عکسونه، ویډیو کلیپونه، متن او موسیقي په یوه تایم‌لاین کېږدئ او MP4 ترې جوړ کړئ. AngCut ستاسو په براوزر کې کار کوي، واټرمارک نه اچوي او فایلونه مو چېرته نه لېږي.",
        cta: "ویډیو جوړول پیل کړئ",
        steps: [
          {
            title: "عکسونه او کلیپونه راوړئ",
            body: "فایلونه AngCut ته راکش کړئ یا یې له خپل کمپیوټر څخه وټاکئ. MP4، MOV او WebM ویډیوګانې، JPG، PNG او HEIC عکسونه او MP3 یا WAV غږونه ټول کار کوي.",
          },
          {
            title: "ترتیب یې کړئ، متن او موسیقي ورزیاته کړئ",
            body: "کلیپونه په هغه ترتیب تایم‌لاین ته راکش کړئ چې غواړئ. د «متن» له برخې سرلیک ورزیات کړئ، یوه سندره د غږ پر ټریک کېږدئ او د کلیپونو ترمنځ ټرانزیشن واچوئ.",
          },
          {
            title: "ویډیو ایکسپورټ کړئ",
            body: "MP4 یا WebM، تر 4K پورې ریزولوشن او د کیفیت کچه وټاکئ، بیا یې ایکسپورټ کړئ. فایل پرته له واټرمارک ستاسو په وسیله کې خوندي کېږي.",
          },
        ],
        features: [
          {
            icon: "clapperboard",
            title: "عکسونه او کلیپونه یوځای",
            body: "ویډیو کلیپونه او عکسونه په څو ټریکونو کې سره ګډ کړئ. عکسونو ته ورو زوم ورکړئ چې سلایډشو مو ولاړ ښکاره نشي.",
          },
          {
            icon: "ratio",
            title: "د هر پلیټفارم لپاره اندازه",
            body: "د YouTube لپاره 16:9، د TikTok، Reels او Shorts لپاره 9:16، د Instagram لپاره 1:1 یا 4:5 وټاکئ، یا خپل پلنوالی او لوړوالی پخپله ولیکئ.",
          },
          {
            icon: "type",
            title: "متن او سرلیکونه",
            body: "16 وړیا فونټونه د څنډې، سیوري او شاتنۍ چوکاټ سره. د سرلیک، فرعي سرلیک، تشریح او لاندې نښې لپاره چمتو بڼې.",
          },
          {
            icon: "layers",
            title: "ټرانزیشنونه او فلټرونه",
            body: "46 ټرانزیشنونه لکه ورو بدلېدل، چټک څرخ او د رڼا څڅېدل، او 31 رنګي فلټرونه چې شدت یې کمولی او زیاتولی شئ.",
          },
          {
            icon: "music",
            title: "موسیقي او غږ",
            body: "څو غږیز ټریکونه ورزیات کړئ، غږ له 0 څخه تر 400% پورې برابر کړئ او موسیقي ورو پیل او ورو پای ته ورسوئ.",
          },
        ],
        tips: [
          "مخکې له پیل څخه د کینوس اندازه وټاکئ. که وروسته له 16:9 څخه 9:16 ته واوړئ، ټول کلیپونه باید بیا ځای پر ځای کړئ.",
          "د عکسونو په سلایډشو کې هر عکس 3 تر 5 ثانیو پورې وښایاست او ورو زوم ورته ورکړئ.",
          "Snapping روښانه کړئ چې کلیپونه پرته له تشې یو بل ته ونښلي، او د کلیپ د لرې کولو پر مهال ripple delete وکاروئ چې تشه پخپله ډکه شي.",
          "په اېډیټر کې ? کېکاږئ چې د کیبورډ ټول شارټکټونه ووینئ.",
        ],
        faqs: [
          {
            q: "ایا دا ویډیو جوړوونکی رښتیا وړیا دی؟",
            a: "هو. AngCut وړیا دی، واټرمارک نه اچوي، د ایکسپورټ حد نه لري او حساب جوړولو ته اړتیا نشته.",
          },
          {
            q: "ایا په ویډیو جوړوونکي کې له عکسونو او موسیقۍ څخه ویډیو جوړولی شم؟",
            a: "هو. عکسونه مو راوړئ، تایم‌لاین ته یې راکش کړئ، بیا یو MP3 یا بل غږیز فایل د غږ پر ټریک کېږدئ. په پای کې موسیقي ورو ورو ختمه کړئ چې ناڅاپه بنده نشي.",
          },
          {
            q: "ایا ویډیو جوړوونکی زما عکسونه او کلیپونه اپلوډ کوي؟",
            a: "نه. فایلونه مو په براوزر کې لوستل کېږي او همدلته کار پرې کېږي، او ستاسو په وسیله کې پاتې کېږي. د بیا پرانیستلو لپاره AngCut یوه کاپي د همدې وسیلې د براوزر په خصوصي زېرمه کې ساتي. پروژه چې ړنګه کړئ، کاپي یې هم ړنګېږي.",
          },
          {
            q: "د ویډیو جوړوونکي پروژې مې چېرته خوندي کېږي؟",
            a: "پخپله ستاسو په براوزر کې. د «پروژې» په پاڼه کې خپلې وروستۍ پروژې ګورئ او نوم یې بدلولی، کاپي کولی یا ړنګولی شئ. پروژې یوازې په هماغه وسیله او براوزر کې وي چې کارولي مو دي.",
          },
          {
            q: "ایا ویډیو جوړوونکی په موبایل کې کارولی شم؟",
            a: "هو. AngCut په موبایل او ټابلېټ کار کوي: د ټایملاین لاندې ټبونه هره برخه په یوه پاڼه کې پرانیزي او ټایملاین په دوو ګوتو لوی او کوچنی کولی شئ. د اوږدو پروژو لپاره لویه پرده لا ښه ده.",
          },
          {
            q: "په ویډیو جوړوونکي کې جوړه شوې ویډیو څومره اوږده کېدای شي؟",
            a: "AngCut د اوږدوالي یا فایل د اندازې هېڅ حد نه لري. اصلي حد ستاسو د وسیلې حافظه او د براوزر په زېرمه کې خالي ځای دی، نو اوږدې 4K پروژې قوي کمپیوټر غواړي.",
          },
          {
            q: "ویډیو جوړوونکی په کومو بڼو ایکسپورټ کوي؟",
            a: "MP4 (H.264 او AAC) او WebM (VP9 او Opus)، له 480p څخه تر 4K پورې، په 24 تر 60 فریمه په ثانیه کې. همدارنګه GIF، غږیز فایل یا یو ولاړ انځور په PNG یا JPG بڼه خوندي کولی شئ.",
          },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "ویدیوساز",
        title: "ویدیوساز رایگان آنلاین، بدون واترمارک",
        description:
          "با AngCut از عکس، کلیپ، متن و موسیقی ویدیوی رایگان بسازید. بدون واترمارک، بدون نیاز به حساب، و فایل‌های شما هیچ جایی آپلود نمی‌شوند.",
        eyebrow: "ویدیوساز رایگان",
        h1: "ویدیوساز رایگان برای عکس، کلیپ و موسیقی",
        intro:
          "عکس‌ها، کلیپ‌ها، متن و موسیقی خود را روی یک تایم‌لاین بگذارید و از آن MP4 بسازید. AngCut در براوزر شما کار می‌کند، واترمارک نمی‌گذارد و فایل‌های شما را به جایی نمی‌فرستد.",
        cta: "ساختن ویدیو را شروع کنید",
        steps: [
          {
            title: "عکس‌ها و کلیپ‌ها را بیاورید",
            body: "فایل‌ها را به AngCut بکشید یا از کمپیوتر خود انتخاب کنید. ویدیوهای MP4، MOV و WebM، عکس‌های JPG، PNG و HEIC و صداهای MP3 یا WAV همه کار می‌کنند.",
          },
          {
            title: "ترتیب بدهید، متن و موسیقی بیفزایید",
            body: "کلیپ‌ها را به ترتیب دلخواه روی تایم‌لاین بکشید. از بخش «متن» عنوان بیفزایید، یک آهنگ را روی ترک صدا بگذارید و میان کلیپ‌ها ترانزیشن بگذارید.",
          },
          {
            title: "از ویدیو خروجی بگیرید",
            body: "MP4 یا WebM، رزولوشن تا 4K و سطح کیفیت را انتخاب کنید و خروجی بگیرید. فایل بدون واترمارک روی دستگاه شما ذخیره می‌شود.",
          },
        ],
        features: [
          {
            icon: "clapperboard",
            title: "عکس و کلیپ با هم",
            body: "کلیپ‌های ویدیویی و عکس‌ها را در چند ترک با هم یکجا کنید. به عکس‌ها زوم آهسته بدهید تا اسلایدشو بی‌حرکت به نظر نرسد.",
          },
          {
            icon: "ratio",
            title: "اندازه برای هر پلتفرم",
            body: "16:9 برای YouTube، 9:16 برای TikTok، Reels و Shorts، 1:1 یا 4:5 برای Instagram، یا عرض و ارتفاع دلخواه خود را بنویسید.",
          },
          {
            icon: "type",
            title: "متن و عنوان",
            body: "16 فونت رایگان با حاشیه، سایه و قاب پس‌زمینه. قالب‌های آماده برای عنوان، زیرعنوان، توضیح و نوشته پایین تصویر.",
          },
          {
            icon: "layers",
            title: "ترانزیشن و فلتر",
            body: "46 ترانزیشن مانند محوشدن، چرخش تند و نشت نور، و 31 فلتر رنگ که شدت آن را کم و زیاد می‌کنید.",
          },
          {
            icon: "music",
            title: "موسیقی و صدا",
            body: "چند ترک صدا بیفزایید، بلندی صدا را از 0 تا 400% تنظیم کنید و موسیقی را آهسته شروع و آهسته تمام کنید.",
          },
        ],
        tips: [
          "پیش از شروع، اندازه کانواس را انتخاب کنید. اگر بعداً از 16:9 به 9:16 بروید، باید همه کلیپ‌ها را دوباره جابه‌جا کنید.",
          "در اسلایدشوی عکس، هر عکس را 3 تا 5 ثانیه نشان دهید و یک زوم آهسته به آن بدهید.",
          "Snapping را روشن کنید تا کلیپ‌ها بدون فاصله به هم بچسپند، و هنگام حذف کلیپ از ripple delete استفاده کنید تا جای خالی خودش پر شود.",
          "در ادیتور ? را فشار دهید تا همه میان‌برهای کیبورد را ببینید.",
        ],
        faqs: [
          {
            q: "آیا این ویدیوساز واقعاً رایگان است؟",
            a: "بله. AngCut رایگان است، واترمارک نمی‌گذارد، محدودیت خروجی ندارد و به ساختن حساب نیاز نیست.",
          },
          {
            q: "آیا با ویدیوساز می‌توانم از عکس و موسیقی ویدیو بسازم؟",
            a: "بله. عکس‌ها را بیاورید، روی تایم‌لاین بکشید، سپس یک فایل MP3 یا صدای دیگر را روی ترک صدا بگذارید. در پایان، موسیقی را آهسته تمام کنید تا ناگهان قطع نشود.",
          },
          {
            q: "آیا ویدیوساز عکس‌ها و کلیپ‌های مرا آپلود می‌کند؟",
            a: "نه. فایل‌های شما در براوزر خوانده و پردازش می‌شوند و روی دستگاه خودتان می‌مانند. برای باز کردن دوباره پروژه، AngCut یک کاپی را در حافظه خصوصی براوزر همان دستگاه نگه می‌دارد. با حذف پروژه، آن کاپی هم حذف می‌شود.",
          },
          {
            q: "پروژه‌های ویدیوساز کجا ذخیره می‌شوند؟",
            a: "خودکار در براوزر شما. در صفحه «پروژه‌ها» پروژه‌های اخیر را می‌بینید و می‌توانید نام آن را عوض، کاپی یا حذف کنید. پروژه‌ها فقط روی همان دستگاه و براوزری هستند که استفاده کرده‌اید.",
          },
          {
            q: "آیا ویدیوساز را روی موبایل استفاده کرده می‌توانم؟",
            a: "بله. AngCut روی موبایل و تبلت کار می‌کند: زبانه‌های زیر تایم‌لاین هر پنل را در یک برگه باز می‌کنند و با دو انگشت تایم‌لاین را بزرگ و کوچک می‌کنید. برای پروژه‌های طولانی صفحه بزرگ‌تر هنوز راحت‌تر است.",
          },
          {
            q: "ویدیویی که در ویدیوساز می‌سازم چقدر طولانی شده می‌تواند؟",
            a: "AngCut هیچ محدودیتی برای طول یا اندازه فایل نمی‌گذارد. محدودیت اصلی حافظه دستگاه شما و جای خالی در حافظه براوزر است، پس پروژه‌های طولانی 4K کمپیوتر قوی‌تر می‌خواهند.",
          },
          {
            q: "ویدیوساز به کدام فارمت‌ها خروجی می‌دهد؟",
            a: "MP4 (H.264 و AAC) و WebM (VP9 و Opus)، از 480p تا 4K با 24 تا 60 فریم در ثانیه. همچنین می‌توانید GIF، فایل صوتی یا یک تصویر ثابت به شکل PNG یا JPG ذخیره کنید.",
          },
        ],
      },
    },
  },
  {
    slug: "compress-video",
    tool: "compress",
    icon: "file-down",
    updated: "2026-12-06",
    related: ["video-converter", "trim-video", "resize-video", "video-to-gif", "cut-video"],
    copy: {
      en: {
        navTitle: "Compress video",
        title: "Compress Video Online Free, No Watermark",
        description:
          "Compress video online for free. Set a target file size like 25 MB and AngCut picks the bitrate. No watermark and no upload: your file stays on your device.",
        eyebrow: "Free video compressor",
        h1: "Compress a video to the file size you need",
        intro:
          "Type the size you want, such as 25 MB, and AngCut sets the bitrate for you. The video is compressed in your browser, so it is never uploaded.",
        cta: "Compress a video",
        steps: [
          {
            title: "Open your video",
            body: "Drag an MP4, MOV, WebM or MKV file into AngCut. It opens on the timeline with the compress settings ready.",
          },
          {
            title: "Set a target size",
            body: "Type a target file size in MB. AngCut shows an estimate, and you can also lower the resolution or frame rate to keep the picture cleaner.",
          },
          {
            title: "Export and save",
            body: "Export as MP4 or WebM. A progress bar shows how far it is, you can cancel at any time, and the smaller file saves to your device.",
          },
        ],
        features: [
          {
            icon: "file-down",
            title: "Target file size",
            body: "Pick the size in MB instead of guessing a bitrate. AngCut works out the bitrate from the length of your video.",
          },
          {
            icon: "sliders",
            title: "Resolution and frame rate",
            body: "Go from 1080p to 720p or from 60 to 30 frames per second to cut the size further while the picture stays clean.",
          },
          {
            icon: "scissors",
            title: "Trim before you compress",
            body: "Remove the parts you don't need, or export only an in/out range. A shorter video fits a small size with better quality.",
          },
          {
            icon: "lock",
            title: "Stays on your device",
            body: "Compression runs in your browser. Your video is not sent to any server, so private clips stay private.",
          },
        ],
        guide: [
          {
            title: "How target size compression works",
            paragraphs: [
              "A video file's size is roughly its bitrate times its length. When you type a target such as 25 MB, AngCut divides that by the length of your video and sets the bitrate for you, so a 30 second clip gets far more data per second than a 5 minute one.",
              "That is why the length matters more than anything else. Trim the slow start and the end first, or export only an in and out range: every second you remove leaves more data for the part you keep, and the picture looks cleaner at the same size.",
            ],
          },
          {
            title: "Keeping the picture clean at a small size",
            paragraphs: [
              "When the target is small for the length, lower the resolution from 1080p to 720p or 480p. A clean 720p video looks better than a blocky 1080p one, especially on a phone screen. Going from 60 to 30 frames per second also saves a lot on most clips.",
              "Set the target a little under the limit you need to meet, for example 9 MB for a 10 MB limit, because sites count file sizes slightly differently. Check the size estimate before you export, and if the result is still too big, lower the target or the resolution and export again.",
            ],
          },
        ],
        tips: [
          "Set the target a little below the limit you need to meet, for example 9 MB for a 10 MB limit, since sites count sizes slightly differently.",
          "Discord's free upload limit is small (10 MB at the time of writing), and WhatsApp and email have their own caps. Check the current limit, then type a target just below it.",
          "Long video and a small target? Lower the resolution to 720p or 480p. A clean 720p looks better than a blocky 1080p.",
          "Trim the start and end first. Every second you remove leaves more data for the rest of the video.",
        ],
        faqs: [
          {
            q: "How small can I compress a video?",
            a: "It depends on the length. A 1-minute clip at 720p usually looks fine at 10 MB, while a 30-minute video squeezed into 25 MB will look soft. If the result looks blocky, lower the resolution or trim the video.",
          },
          {
            q: "Does compressing a video lower its quality?",
            a: "Some, yes: a smaller file keeps less detail in each frame. With a sensible target and a matching resolution, most people won't notice the difference on a phone screen.",
          },
          {
            q: "Is there a file size limit for compressing videos in AngCut?",
            a: "AngCut sets no limit. The practical limit is your device's memory and the free space in browser storage, so very large files work best on a computer with plenty of memory.",
          },
          {
            q: "Is my video uploaded when I compress it?",
            a: "No. AngCut compresses the video inside your browser and the file never leaves your device. There is also no watermark and no account needed.",
          },
          {
            q: "How long does it take to compress a video?",
            a: "It depends on the video's length and resolution and on your computer, because the work happens on your device. The progress bar shows how far it is, and you can cancel at any time.",
          },
          {
            q: "Can I compress a video for WhatsApp or email?",
            a: "Yes. Look up the current size limit of the app or email service, type a target just below it and export as MP4, which plays on almost every phone and computer.",
          },
          {
            q: "Which video formats can I compress?",
            a: "You can open MP4, MOV, WebM and MKV files when your browser can decode the codec. Export as MP4 (H.264) for the widest support, or WebM (VP9).",
          },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو کمپرس کړئ",
        title: "ویډیو کمپرس کړئ، وړیا او پرته له واټرمارک",
        description:
          "ویډیو په وړیا ډول کمپرس کړئ. د فایل اندازه لکه 25 MB وټاکئ او AngCut پخپله بیټ‌ریټ برابروي. واټرمارک نشته او فایل مو نه اپلوډ کېږي.",
        eyebrow: "وړیا ویډیو کمپرسر",
        h1: "ویډیو هغې اندازې ته کمپرس کړئ چې اړتیا ورته لرئ",
        intro:
          "هغه اندازه ولیکئ چې غواړئ، لکه 25 MB، او AngCut بیټ‌ریټ درته برابروي. ویډیو ستاسو په براوزر کې کمپرس کېږي، نو هېڅکله نه اپلوډ کېږي.",
        cta: "ویډیو کمپرس کړئ",
        steps: [
          {
            title: "ویډیو پرانیزئ",
            body: "یو MP4، MOV، WebM یا MKV فایل AngCut ته راکش کړئ. ویډیو په تایم‌لاین کې پرانیستل کېږي او د کمپرس تنظیمات چمتو وي.",
          },
          {
            title: "د فایل اندازه وټاکئ",
            body: "د فایل اندازه په MB ولیکئ. AngCut اټکل درښيي، او د ښه انځور لپاره ریزولوشن یا فریم ریټ هم ټیټولی شئ.",
          },
          {
            title: "ایکسپورټ یې کړئ",
            body: "په MP4 یا WebM بڼه یې ایکسپورټ کړئ. د پرمختګ پټه ښيي چې څومره پاتې دي، هر وخت یې بندولی شئ، او کوچنی فایل ستاسو په وسیله کې خوندي کېږي.",
          },
        ],
        features: [
          {
            icon: "file-down",
            title: "د فایل ټاکلې اندازه",
            body: "د بیټ‌ریټ پر ځای یوازې اندازه په MB وټاکئ. AngCut د ویډیو له اوږدوالي سره سم بیټ‌ریټ پخپله حسابوي.",
          },
          {
            icon: "sliders",
            title: "ریزولوشن او فریم ریټ",
            body: "له 1080p څخه 720p ته یا له 60 څخه 30 فریمه په ثانیه کې راښکته شئ چې فایل نور هم کوچنی شي او انځور پاک پاتې شي.",
          },
          {
            icon: "scissors",
            title: "مخکې له کمپرس څخه یې لنډه کړئ",
            body: "اضافي برخې لرې کړئ، یا یوازې د پیل او پای ترمنځ برخه ایکسپورټ کړئ. لنډه ویډیو په کوچنۍ اندازه کې په ښه کیفیت ځایېږي.",
          },
          {
            icon: "lock",
            title: "ستاسو په وسیله کې پاتې کېږي",
            body: "کمپرس ستاسو په براوزر کې کېږي. ویډیو هېڅ سرور ته نه لېږل کېږي، نو شخصي کلیپونه مو شخصي پاتې کېږي.",
          },
        ],
        guide: [
          {
            title: "د هدف اندازې فشرده کول څنګه کار کوي",
            paragraphs: [
              "د ویډیو فایل اندازه نږدې د هغې bitrate ضرب د هغې اوږدوالی ده. کله چې یو هدف لکه 25 MB ټایپ کړئ، AngCut هغه د ویډیو پر اوږدوالي وېشي او bitrate درته ټاکي، نو یو ۳۰ ثانیه‌یي کلیپ په هره ثانیه کې تر ۵ دقیقه‌یي کلیپ ډېر معلومات اخلي.",
              "له همدې امله اوږدوالی تر هر څه مهم دی. لومړی ورو پیل او پای لنډ کړئ، یا یوازې د پیل او پای ټکو ترمنځ برخه ایکسپورټ کړئ: هره لرې شوې ثانیه پاتې برخې ته ډېر معلومات پرېږدي، او انځور په همغه اندازه کې پاک ښکاري.",
            ],
          },
          {
            title: "په کوچنۍ اندازه کې پاک انځور",
            paragraphs: [
              "کله چې هدف د اوږدوالي لپاره کوچنی وي، ریزولوشن له 1080p څخه 720p یا 480p ته راټیټ کړئ. یوه پاکه 720p ویډیو تر ټوټې ټوټې 1080p ښه ښکاري، په ځانګړي ډول د موبایل په پرده. له 60 څخه 30 فریمه په ثانیه کې هم په ډېرو کلیپونو کې ډېره اندازه سپموي.",
              "هدف د اړین حد څخه یو څه ټیټ وټاکئ، د بېلګې په توګه د 10 MB حد لپاره 9 MB، ځکه سایټونه د فایل اندازه یو څه بېل حسابوي. مخکې له ایکسپورټ اټکلي اندازه وګورئ، او که پایله لا هم لویه وه، هدف یا ریزولوشن ټیټ کړئ او بیا ایکسپورټ وکړئ.",
            ],
          },
        ],
        tips: [
          "اندازه له حد څخه لږ ټیټه وټاکئ، د بېلګې په توګه د 10 MB حد لپاره 9 MB، ځکه ویب‌پاڼې اندازه یو څه بېل حسابوي.",
          "د Discord وړیا حد کوچنی دی (د لیکلو پر مهال 10 MB)، او WhatsApp او برېښنالیک هم خپل حدونه لري. اوسنی حد وګورئ او اندازه ترې لږ ټیټه ولیکئ.",
          "اوږده ویډیو او کوچنۍ اندازه؟ ریزولوشن 720p یا 480p ته راټیټ کړئ. پاک 720p تر ړنګ ړنګ 1080p ښه ښکاري.",
          "لومړی پیل او پای لنډ کړئ. هره ثانیه چې لرې کوئ، د پاتې ویډیو لپاره ډېر ځای پرېږدي.",
        ],
        faqs: [
          {
            q: "ویډیو تر کومې اندازې کمپرس کولی شم؟",
            a: "دا د ویډیو په اوږدوالي پورې اړه لري. یوه 1 دقیقه‌یي ویډیو په 720p کې په 10 MB کې معمولاً ښه ښکاري، خو 30 دقیقه‌یي ویډیو په 25 MB کې به تته ښکاري. که پایله ړنګه وه، ریزولوشن ټیټ کړئ یا ویډیو لنډه کړئ.",
          },
          {
            q: "ایا د ویډیو کمپرس کول یې کیفیت کموي؟",
            a: "هو، تر یوه حده: کوچنی فایل په هر فریم کې لږ جزئیات ساتي. که اندازه او ریزولوشن مناسب وټاکئ، ډېری خلک به یې په موبایل کې توپیر ونه ویني.",
          },
          {
            q: "ایا په AngCut کې د ویډیو کمپرس لپاره د فایل اندازې حد شته؟",
            a: "AngCut هېڅ حد نه لري. اصلي حد ستاسو د وسیلې حافظه او د براوزر په زېرمه کې خالي ځای دی، نو ډېر لوی فایلونه په داسې کمپیوټر کې ښه کار کوي چې ډېره حافظه ولري.",
          },
          {
            q: "ایا د کمپرس پر مهال زما ویډیو اپلوډ کېږي؟",
            a: "نه. AngCut ویډیو ستاسو په براوزر کې کمپرس کوي او فایل مو له وسیلې نه وځي. واټرمارک هم نشته او حساب ته اړتیا نشته.",
          },
          {
            q: "د ویډیو کمپرس کول څومره وخت نیسي؟",
            a: "دا د ویډیو په اوږدوالي، ریزولوشن او ستاسو په کمپیوټر پورې اړه لري، ځکه کار ستاسو په وسیله کې کېږي. د پرمختګ پټه ښيي چې څومره پاتې دي، او هر وخت یې بندولی شئ.",
          },
          {
            q: "ایا ویډیو د WhatsApp یا برېښنالیک لپاره کمپرس کولی شم؟",
            a: "هو. د هغه اپ یا برېښنالیک اوسنی حد وګورئ، اندازه ترې لږ ټیټه ولیکئ او په MP4 بڼه یې ایکسپورټ کړئ چې نږدې په هر موبایل او کمپیوټر کې چلېږي.",
          },
          {
            q: "کومې ویډیو بڼې کمپرس کولی شم؟",
            a: "MP4، MOV، WebM او MKV فایلونه پرانیستلی شئ، په دې شرط چې براوزر مو یې کوډیک ولوستلی شي. د ډېر ملاتړ لپاره MP4 (H.264) یا WebM (VP9) ایکسپورټ کړئ.",
          },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "فشرده‌سازی ویدیو",
        title: "فشرده‌سازی ویدیو آنلاین، رایگان و بدون واترمارک",
        description:
          "ویدیو را رایگان فشرده کنید. اندازه فایل مثل 25 MB را بنویسید و AngCut بیت‌ریت را تنظیم می‌کند. بدون واترمارک و بدون آپلود؛ فایل روی دستگاه شما می‌ماند.",
        eyebrow: "فشرده‌ساز رایگان ویدیو",
        h1: "ویدیو را به اندازه‌ای که لازم دارید فشرده کنید",
        intro:
          "اندازه دلخواه را بنویسید، مثلاً 25 MB، و AngCut بیت‌ریت را برایتان تنظیم می‌کند. ویدیو در براوزر شما فشرده می‌شود و هرگز آپلود نمی‌شود.",
        cta: "ویدیو را فشرده کنید",
        steps: [
          {
            title: "ویدیو را باز کنید",
            body: "یک فایل MP4، MOV، WebM یا MKV را به AngCut بکشید. ویدیو روی تایم‌لاین باز می‌شود و تنظیمات فشرده‌سازی آماده است.",
          },
          {
            title: "اندازه هدف را بنویسید",
            body: "اندازه فایل را به MB بنویسید. AngCut یک تخمین نشان می‌دهد، و برای تصویر پاک‌تر می‌توانید رزولوشن یا تعداد فریم را هم پایین بیاورید.",
          },
          {
            title: "خروجی بگیرید و ذخیره کنید",
            body: "به شکل MP4 یا WebM خروجی بگیرید. نوار پیشرفت نشان می‌دهد چقدر مانده، هر وقت خواستید لغوش کنید، و فایل کوچک‌تر روی دستگاه شما ذخیره می‌شود.",
          },
        ],
        features: [
          {
            icon: "file-down",
            title: "اندازه هدف فایل",
            body: "به جای حدس زدن بیت‌ریت، فقط اندازه را به MB انتخاب کنید. AngCut بیت‌ریت را از روی طول ویدیو حساب می‌کند.",
          },
          {
            icon: "sliders",
            title: "رزولوشن و تعداد فریم",
            body: "از 1080p به 720p یا از 60 به 30 فریم در ثانیه بروید تا فایل کوچک‌تر شود و تصویر پاک بماند.",
          },
          {
            icon: "scissors",
            title: "پیش از فشرده‌سازی کوتاه کنید",
            body: "بخش‌های اضافی را بردارید، یا فقط بازه میان نقطه شروع و پایان را خروجی بگیرید. ویدیوی کوتاه‌تر با کیفیت بهتر در اندازه کوچک جا می‌شود.",
          },
          {
            icon: "lock",
            title: "روی دستگاه شما می‌ماند",
            body: "فشرده‌سازی در براوزر شما انجام می‌شود. ویدیو به هیچ سروری فرستاده نمی‌شود و کلیپ‌های شخصی شما شخصی می‌مانند.",
          },
        ],
        guide: [
          {
            title: "فشرده‌سازی با اندازه هدف چطور کار می‌کند",
            paragraphs: [
              "اندازه فایل ویدیو تقریباً bitrate ضرب در طول آن است. وقتی هدفی مثل 25 MB تایپ می‌کنید، AngCut آن را بر طول ویدیو تقسیم می‌کند و bitrate را برایتان تنظیم می‌کند، پس یک کلیپ ۳۰ ثانیه‌ای در هر ثانیه داده بسیار بیشتری از یک کلیپ ۵ دقیقه‌ای می‌گیرد.",
              "به همین دلیل طول ویدیو از هر چیزی مهم‌تر است. اول شروع کند و انتها را کوتاه کنید، یا فقط بازه میان نقطه شروع و پایان را خروجی بگیرید: هر ثانیه‌ای که حذف می‌کنید داده بیشتری برای بخش باقی‌مانده می‌گذارد و تصویر در همان اندازه تمیزتر است.",
            ],
          },
          {
            title: "تصویر تمیز در اندازه کوچک",
            paragraphs: [
              "وقتی هدف برای طول ویدیو کوچک است، رزولوشن را از 1080p به 720p یا 480p پایین بیاورید. یک ویدیوی تمیز 720p از یک 1080p شطرنجی بهتر دیده می‌شود، به‌خصوص روی صفحه گوشی. رفتن از 60 به 30 فریم در ثانیه هم در بیشتر کلیپ‌ها حجم زیادی کم می‌کند.",
              "هدف را کمی پایین‌تر از محدودیت لازم بگذارید، مثلاً 9 MB برای محدودیت 10 MB، چون سایت‌ها اندازه فایل را کمی متفاوت حساب می‌کنند. پیش از خروجی، تخمین اندازه را ببینید و اگر نتیجه هنوز بزرگ بود، هدف یا رزولوشن را پایین بیاورید و دوباره خروجی بگیرید.",
            ],
          },
        ],
        tips: [
          "اندازه هدف را کمی پایین‌تر از حد بگذارید، مثلاً 9 MB برای حد 10 MB، چون سایت‌ها اندازه را کمی متفاوت حساب می‌کنند.",
          "حد آپلود رایگان Discord کوچک است (هنگام نوشتن این متن 10 MB)، و WhatsApp و ایمیل هم حد خود را دارند. حد فعلی را ببینید و اندازه را کمی پایین‌تر از آن بنویسید.",
          "ویدیوی طولانی و اندازه کوچک؟ رزولوشن را به 720p یا 480p پایین بیاورید. یک 720p پاک از یک 1080p خراب‌شده بهتر دیده می‌شود.",
          "اول ابتدا و انتهای ویدیو را کوتاه کنید. هر ثانیه‌ای که حذف می‌کنید، جای بیشتری برای باقی ویدیو می‌گذارد.",
        ],
        faqs: [
          {
            q: "ویدیو را تا چه اندازه کوچک فشرده کرده می‌توانم؟",
            a: "بستگی به طول ویدیو دارد. یک کلیپ 1 دقیقه‌ای با 720p در 10 MB معمولاً خوب دیده می‌شود، اما ویدیوی 30 دقیقه‌ای در 25 MB تار به نظر می‌رسد. اگر نتیجه خراب بود، رزولوشن را پایین بیاورید یا ویدیو را کوتاه کنید.",
          },
          {
            q: "آیا فشرده‌سازی کیفیت ویدیو را پایین می‌آورد؟",
            a: "تا اندازه‌ای بله: فایل کوچک‌تر جزئیات کمتری در هر فریم نگه می‌دارد. اگر اندازه و رزولوشن مناسب انتخاب کنید، بیشتر مردم روی صفحه موبایل فرقی نمی‌بینند.",
          },
          {
            q: "آیا AngCut برای فشرده‌سازی ویدیو محدودیت اندازه فایل دارد؟",
            a: "AngCut هیچ محدودیتی نمی‌گذارد. محدودیت اصلی حافظه دستگاه شما و جای خالی در حافظه براوزر است، پس فایل‌های خیلی بزرگ روی کمپیوتری با حافظه زیاد بهتر کار می‌کنند.",
          },
          {
            q: "آیا هنگام فشرده‌سازی، ویدیوی من آپلود می‌شود؟",
            a: "نه. AngCut ویدیو را داخل براوزر شما فشرده می‌کند و فایل از دستگاه شما بیرون نمی‌رود. واترمارک هم ندارد و به حساب نیاز نیست.",
          },
          {
            q: "فشرده‌سازی ویدیو چقدر وقت می‌گیرد؟",
            a: "بستگی به طول و رزولوشن ویدیو و کمپیوتر شما دارد، چون کار روی دستگاه خودتان انجام می‌شود. نوار پیشرفت نشان می‌دهد چقدر مانده و هر وقت خواستید می‌توانید لغوش کنید.",
          },
          {
            q: "آیا ویدیو را برای WhatsApp یا ایمیل فشرده کرده می‌توانم؟",
            a: "بله. حد فعلی همان اپ یا سرویس ایمیل را ببینید، اندازه هدف را کمی پایین‌تر بنویسید و به شکل MP4 خروجی بگیرید که تقریباً روی هر موبایل و کمپیوتر پخش می‌شود.",
          },
          {
            q: "کدام فارمت‌های ویدیو را فشرده کرده می‌توانم؟",
            a: "فایل‌های MP4، MOV، WebM و MKV را باز می‌کنید، به شرطی که براوزر شما کدک آن را بخواند. برای پشتیبانی بیشتر MP4 (H.264) یا WebM (VP9) خروجی بگیرید.",
          },
        ],
      },
    },
  },
  {
    slug: "video-to-mp3",
    tool: "to-mp3",
    icon: "music",
    updated: "2026-12-06",
    related: ["audio-cutter", "mute-video", "add-music-to-video", "video-converter", "trim-video", "compress-video"],
    copy: {
      en: {
        navTitle: "Video to MP3",
        title: "Video to MP3 Converter Online, Free",
        description:
          "Convert video to MP3 and extract audio from MP4, MOV or WebM for free. No upload and no watermark: AngCut works in your browser. WAV, M4A and OGG too.",
        eyebrow: "Extract audio from video",
        h1: "Convert video to MP3 and extract the audio",
        intro:
          "Open a video, pick MP3 and save just the sound. AngCut does it in your browser, so your file is never uploaded.",
        cta: "Extract audio",
        steps: [
          {
            title: "Open your video",
            body: "Drag an MP4, MOV, WebM or MKV file into AngCut, or pick it from your computer.",
          },
          {
            title: "Pick the part and the format",
            body: "Export is already set to audio only. Choose MP3, WAV, M4A or OGG. To keep only part of the sound, set an in and an out point on the timeline.",
          },
          {
            title: "Save the audio file",
            body: "Export, and the audio file saves to your device. Nothing is added to the sound and there is no watermark.",
          },
        ],
        features: [
          {
            icon: "music",
            title: "MP3, WAV, M4A or OGG",
            body: "MP3 plays everywhere, WAV keeps full quality for more editing, M4A (AAC) suits Apple devices and OGG (Opus) makes small files.",
          },
          {
            icon: "scissors",
            title: "Export only the part you need",
            body: "Set in and out points to save one song, quote or sound effect instead of the whole soundtrack.",
          },
          {
            icon: "audio-lines",
            title: "See the sound",
            body: "Waveforms on the clip show where speech or music starts, so you can cut in the right place.",
          },
          {
            icon: "sliders",
            title: "Volume and fades",
            body: "Raise a quiet recording up to 400% and add a fade in or fade out before you export.",
          },
          {
            icon: "lock",
            title: "No upload",
            body: "The audio is extracted in your browser. Your video never leaves your device.",
          },
        ],
        tips: [
          "Choose WAV if you will edit the audio again later, and MP3 for sharing and playing on any device.",
          "Trim the silence at the start before you export so the track begins right away.",
          "Quiet speech? Raise the clip volume to 150-200% and listen before you export. Going much higher can distort the sound.",
          "Only extract audio from videos you made or have the right to use.",
        ],
        faqs: [
          {
            q: "How do I extract audio from an MP4 file?",
            a: "Open the MP4 in AngCut from this page. Export is set to audio only, so pick MP3 (or WAV, M4A, OGG) and export. The audio file saves to your device.",
          },
          {
            q: "Does converting video to MP3 lose quality?",
            a: "MP3 is a compressed format, so a little detail is lost, but for speech and most music you won't hear it. If you need the exact sound for more editing, export WAV instead.",
          },
          {
            q: "Can I convert a YouTube link to MP3 with AngCut?",
            a: "No. AngCut works with video files on your device and doesn't download from websites. Use files you made or have permission to use.",
          },
          {
            q: "Is there a size limit for converting video to MP3?",
            a: "AngCut sets no limit. Very long or very large videos depend on your device's memory and the free space in browser storage, so a computer works best for them.",
          },
          {
            q: "Is my video uploaded to extract the audio?",
            a: "No. The video is read and the audio is saved in your browser, so the file stays on your device. It's free, with no watermark and no account.",
          },
          {
            q: "Can I extract audio from several videos at once?",
            a: "One export at a time. Put several videos on the timeline one after another to save their sound as one audio file, or export each video separately.",
          },
          {
            q: "Can I convert video to MP3 on my phone?",
            a: "Yes. Add the video, press Export, choose Audio and MP3. The editor works on phones and tablets, so you can do it all in your phone's browser.",
          },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو په MP3",
        title: "ویډیو په MP3 بدلول، وړیا او آنلاین",
        description:
          "ویډیو په MP3 بدله کړئ او له MP4، MOV یا WebM څخه غږ په وړیا ډول جلا کړئ. اپلوډ او واټرمارک نشته؛ AngCut په براوزر کې کار کوي. WAV، M4A او OGG هم.",
        eyebrow: "له ویډیو څخه غږ جلا کړئ",
        h1: "ویډیو په MP3 بدله کړئ او غږ یې جلا کړئ",
        intro:
          "ویډیو پرانیزئ، MP3 وټاکئ او یوازې غږ یې خوندي کړئ. AngCut دا کار ستاسو په براوزر کې کوي، نو فایل مو هېڅکله نه اپلوډ کېږي.",
        cta: "غږ جلا کړئ",
        steps: [
          {
            title: "ویډیو پرانیزئ",
            body: "یو MP4، MOV، WebM یا MKV فایل AngCut ته راکش کړئ، یا یې له خپل کمپیوټر څخه وټاکئ.",
          },
          {
            title: "برخه او بڼه وټاکئ",
            body: "ایکسپورټ له مخکې یوازې پر غږ برابر دی. MP3، WAV، M4A یا OGG وټاکئ. که یوازې یوه برخه غواړئ، په تایم‌لاین کې د پیل او پای ټکي وټاکئ.",
          },
          {
            title: "غږیز فایل خوندي کړئ",
            body: "ایکسپورټ یې کړئ او غږیز فایل ستاسو په وسیله کې خوندي کېږي. غږ ته هېڅ شی نه ورزیاتېږي او واټرمارک نشته.",
          },
        ],
        features: [
          {
            icon: "music",
            title: "MP3، WAV، M4A یا OGG",
            body: "MP3 هر ځای چلېږي، WAV د نورې سمونې لپاره بشپړ کیفیت ساتي، M4A (AAC) د Apple وسیلو لپاره ښه دی او OGG (Opus) کوچني فایلونه جوړوي.",
          },
          {
            icon: "scissors",
            title: "یوازې اړینه برخه ایکسپورټ کړئ",
            body: "د پیل او پای ټکي وټاکئ چې یوه سندره، یوه خبره یا یو غږ خوندي کړئ، نه ټول غږ.",
          },
          {
            icon: "audio-lines",
            title: "غږ وګورئ",
            body: "د کلیپ پر سر د غږ څپې ښيي چې خبرې یا موسیقي له کومه ځایه پیلېږي، نو په سم ځای کې یې پرې کولی شئ.",
          },
          {
            icon: "sliders",
            title: "د غږ کچه او ورو پیل",
            body: "ورو ثبت شوی غږ تر 400% پورې لوړ کړئ او مخکې له ایکسپورټ څخه ورو پیل یا ورو پای ورزیات کړئ.",
          },
          {
            icon: "lock",
            title: "اپلوډ نشته",
            body: "غږ ستاسو په براوزر کې جلا کېږي. ویډیو مو هېڅکله له وسیلې نه وځي.",
          },
        ],
        tips: [
          "که غږ وروسته بیا سمولئ، WAV وټاکئ؛ د شریکولو او په هره وسیله کې د اورېدلو لپاره MP3 وټاکئ.",
          "مخکې له ایکسپورټ څخه په پیل کې چوپتیا لرې کړئ چې غږ سمدستي پیل شي.",
          "خبرې ورو اورېدل کېږي؟ د کلیپ غږ 150 تر 200% ته لوړ کړئ او مخکې له ایکسپورټ څخه یې واورئ. تر دې ډېر لوړ غږ کېدای شي خراب شي.",
          "یوازې له هغو ویډیوګانو غږ جلا کړئ چې ستاسو خپلې دي یا د کارولو اجازه یې لرئ.",
        ],
        faqs: [
          {
            q: "له MP4 فایل څخه غږ څنګه جلا کړم؟",
            a: "له همدې پاڼې څخه MP4 په AngCut کې پرانیزئ. ایکسپورټ یوازې پر غږ برابر دی، نو MP3 (یا WAV، M4A، OGG) وټاکئ او ایکسپورټ یې کړئ. غږیز فایل ستاسو په وسیله کې خوندي کېږي.",
          },
          {
            q: "ایا ویډیو په MP3 بدلول کیفیت کموي؟",
            a: "MP3 کمپرس شوې بڼه ده، نو لږ جزئیات له منځه ځي، خو په خبرو او ډېری موسیقۍ کې یې نه اورئ. که د نورې سمونې لپاره دقیق غږ غواړئ، WAV ایکسپورټ کړئ.",
          },
          {
            q: "ایا په AngCut کې د YouTube لینک په MP3 بدلولی شم؟",
            a: "نه. AngCut ستاسو په وسیله کې له ویډیو فایلونو سره کار کوي او له ویب‌پاڼو څه نه ډاونلوډ کوي. هغه فایلونه وکاروئ چې ستاسو خپل دي یا د کارولو اجازه یې لرئ.",
          },
          {
            q: "ایا د ویډیو په MP3 بدلولو لپاره د اندازې حد شته؟",
            a: "AngCut هېڅ حد نه لري. ډېرې اوږدې یا لویې ویډیوګانې ستاسو د وسیلې په حافظې او د براوزر په زېرمه کې په خالي ځای پورې اړه لري، نو د دوی لپاره کمپیوټر غوره دی.",
          },
          {
            q: "ایا د غږ د جلا کولو لپاره زما ویډیو اپلوډ کېږي؟",
            a: "نه. ویډیو ستاسو په براوزر کې لوستل کېږي او غږ همدلته خوندي کېږي، نو فایل مو په وسیله کې پاتې کېږي. وړیا دی، واټرمارک نه لري او حساب ته اړتیا نشته.",
          },
          {
            q: "ایا له څو ویډیوګانو څخه په یو ځل غږ جلا کولی شم؟",
            a: "په یو وخت کې یو ایکسپورټ کېږي. څو ویډیوګانې په تایم‌لاین کې یو په بل پسې کېږدئ چې غږ یې د یو فایل په توګه خوندي شي، یا هره ویډیو جلا ایکسپورټ کړئ.",
          },
          {
            q: "ایا په موبایل کې ویډیو په MP3 بدلولی شم؟",
            a: "هو. ویډیو ورزیاته کړئ، اېکسپورټ ووهئ، غږ او MP3 وټاکئ. اېډیټر په موبایل او ټابلېټ کار کوي، نو ټول کار د موبایل په براوزر کې کولی شئ.",
          },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "ویدیو به MP3",
        title: "تبدیل ویدیو به MP3، رایگان و آنلاین",
        description:
          "ویدیو را به MP3 تبدیل کنید و صدای MP4، MOV یا WebM را رایگان جدا کنید. بدون آپلود و بدون واترمارک؛ AngCut در براوزر کار می‌کند. WAV، M4A و OGG هم.",
        eyebrow: "جدا کردن صدا از ویدیو",
        h1: "ویدیو را به MP3 تبدیل کنید و صدایش را جدا کنید",
        intro:
          "ویدیو را باز کنید، MP3 را انتخاب کنید و فقط صدا را ذخیره کنید. AngCut این کار را در براوزر شما انجام می‌دهد، پس فایل شما هرگز آپلود نمی‌شود.",
        cta: "صدا را جدا کنید",
        steps: [
          {
            title: "ویدیو را باز کنید",
            body: "یک فایل MP4، MOV، WebM یا MKV را به AngCut بکشید، یا از کمپیوتر خود انتخاب کنید.",
          },
          {
            title: "بخش و فارمت را انتخاب کنید",
            body: "خروجی از پیش روی فقط صدا تنظیم شده است. MP3، WAV، M4A یا OGG را انتخاب کنید. اگر فقط بخشی از صدا را می‌خواهید، روی تایم‌لاین نقطه شروع و پایان بگذارید.",
          },
          {
            title: "فایل صوتی را ذخیره کنید",
            body: "خروجی بگیرید و فایل صوتی روی دستگاه شما ذخیره می‌شود. چیزی به صدا افزوده نمی‌شود و واترمارک ندارد.",
          },
        ],
        features: [
          {
            icon: "music",
            title: "MP3، WAV، M4A یا OGG",
            body: "MP3 همه‌جا پخش می‌شود، WAV کیفیت کامل را برای ویرایش بیشتر نگه می‌دارد، M4A (AAC) برای دستگاه‌های Apple خوب است و OGG (Opus) فایل کوچک می‌سازد.",
          },
          {
            icon: "scissors",
            title: "فقط بخش لازم را خروجی بگیرید",
            body: "نقطه شروع و پایان بگذارید تا یک آهنگ، یک جمله یا یک صدا را ذخیره کنید، نه همه صدای ویدیو را.",
          },
          {
            icon: "audio-lines",
            title: "صدا را ببینید",
            body: "موج صدا روی کلیپ نشان می‌دهد گفتار یا موسیقی از کجا شروع می‌شود، تا در جای درست ببرید.",
          },
          {
            icon: "sliders",
            title: "بلندی صدا و محوشدن",
            body: "صدای ضعیف را تا 400% بلند کنید و پیش از خروجی، شروع یا پایان آهسته بیفزایید.",
          },
          {
            icon: "lock",
            title: "بدون آپلود",
            body: "صدا در براوزر شما جدا می‌شود. ویدیوی شما هرگز از دستگاه بیرون نمی‌رود.",
          },
        ],
        tips: [
          "اگر بعداً صدا را دوباره ویرایش می‌کنید WAV را انتخاب کنید، و برای فرستادن و پخش روی هر دستگاه MP3 را.",
          "پیش از خروجی، سکوت ابتدای کلیپ را بردارید تا صدا فوراً شروع شود.",
          "گفتار آهسته است؟ بلندی صدای کلیپ را به 150 تا 200% برسانید و پیش از خروجی گوش کنید. بلندتر از این ممکن است صدا را خراب کند.",
          "فقط از ویدیوهایی صدا جدا کنید که خودتان ساخته‌اید یا اجازه استفاده از آن را دارید.",
        ],
        faqs: [
          {
            q: "صدا را از فایل MP4 چطور جدا کنم؟",
            a: "از همین صفحه، MP4 را در AngCut باز کنید. خروجی روی فقط صدا تنظیم است، پس MP3 (یا WAV، M4A، OGG) را انتخاب کنید و خروجی بگیرید. فایل صوتی روی دستگاه شما ذخیره می‌شود.",
          },
          {
            q: "آیا تبدیل ویدیو به MP3 کیفیت را کم می‌کند؟",
            a: "MP3 یک فارمت فشرده است، پس کمی جزئیات از بین می‌رود، اما در گفتار و بیشتر موسیقی آن را نمی‌شنوید. اگر صدای دقیق برای ویرایش بیشتر لازم دارید، WAV خروجی بگیرید.",
          },
          {
            q: "آیا با AngCut لینک YouTube را به MP3 تبدیل کرده می‌توانم؟",
            a: "نه. AngCut با فایل‌های ویدیویی روی دستگاه شما کار می‌کند و از سایت‌ها چیزی دانلود نمی‌کند. از فایل‌هایی استفاده کنید که خودتان ساخته‌اید یا اجازه آن را دارید.",
          },
          {
            q: "آیا تبدیل ویدیو به MP3 محدودیت اندازه دارد؟",
            a: "AngCut هیچ محدودیتی نمی‌گذارد. ویدیوهای خیلی طولانی یا بزرگ به حافظه دستگاه شما و جای خالی حافظه براوزر بستگی دارند، پس برای آن‌ها کمپیوتر بهتر است.",
          },
          {
            q: "آیا برای جدا کردن صدا، ویدیوی من آپلود می‌شود؟",
            a: "نه. ویدیو در براوزر شما خوانده و صدا همان‌جا ذخیره می‌شود، پس فایل روی دستگاه شما می‌ماند. رایگان است، واترمارک ندارد و حساب لازم نیست.",
          },
          {
            q: "آیا از چند ویدیو یکجا صدا جدا کرده می‌توانم؟",
            a: "هر بار یک خروجی. چند ویدیو را پشت سر هم روی تایم‌لاین بگذارید تا صدای همه یک فایل شود، یا از هر ویدیو جداگانه خروجی بگیرید.",
          },
          {
            q: "آیا روی موبایل ویدیو را به MP3 تبدیل کرده می‌توانم؟",
            a: "بله. ویدیو را اضافه کنید، خروجی را بزنید و صدا و MP3 را انتخاب کنید. ویرایشگر روی موبایل و تبلت کار می‌کند، پس همه کار را در مرورگر موبایل انجام می‌دهید.",
          },
        ],
      },
    },
  },
  {
    slug: "video-to-gif",
    tool: "to-gif",
    icon: "image",
    updated: "2026-12-06",
    related: ["gif-to-mp4", "trim-video", "crop-video", "video-converter", "compress-video", "add-text-to-video"],
    copy: {
      en: {
        navTitle: "Video to GIF",
        title: "Video to GIF Converter Online, Free, No Watermark",
        description: "Turn a video clip into a GIF for free in your browser. Pick the part you want, set the width and frame rate, and save it with no watermark and no upload.",
        eyebrow: "Video to GIF",
        h1: "Make a GIF from any video, free",
        intro: "Pick the few seconds you want, choose the width and frame rate, and save a GIF you can post in chats, docs and forums. Your video stays on your device.",
        cta: "Make a GIF",
        steps: [
          { title: "Add your video", body: "Drag an MP4, MOV, WebM or MKV file into AngCut, or pick it from your computer. It goes straight onto the timeline." },
          { title: "Pick the part you want", body: "Trim the clip by dragging its edges, or set an in and out point so only that range goes into the GIF. You can also crop or add text first." },
          { title: "Export as GIF", body: "The export is already set to GIF. Choose the width and frame rate, check the size estimate, then export and download the file." },
        ],
        features: [
          { icon: "sliders", title: "Width and frame rate", body: "Set how wide the GIF is and how many frames per second it plays. Smaller numbers give smaller files." },
          { icon: "scissors", title: "Export only a range", body: "Set in and out points on the timeline and AngCut turns just that part into a GIF." },
          { icon: "type", title: "Add a caption first", body: "Put text on the clip with 16 free fonts, outline and shadow, so the GIF says what you mean." },
          { icon: "crop", title: "Crop to the action", body: "Cut away the edges and keep the part that matters. Square and vertical canvas sizes work too." },
          { icon: "lock", title: "No upload", body: "The GIF is made in your browser. Your video is never sent to a server." },
        ],
        guide: [
          {
            title: "Why GIFs get big, and how to keep them small",
            paragraphs: [
              "GIF is an old format that stores every frame as a full picture with a limited set of colours, so it is much less efficient than MP4. Three things decide the size: how long the clip is, how wide it is and how many frames per second it plays.",
              "Keep the clip under 10 seconds, set the width to 480 px for chats and forums, and use 10 to 15 frames per second. Together these usually turn a huge GIF into one small enough to post anywhere. Check the size estimate in the export window before you save.",
            ],
          },
          {
            title: "Make the GIF say what you mean",
            paragraphs: [
              "A GIF has no sound, so if the audio carried the joke or the message, add a short caption with one of the 16 free fonts, using an outline or shadow so it stays readable on any background. Crop away the edges to keep the eye on the action.",
              "If you need sound or the GIF is still too large, export an MP4 instead: most chat apps play short videos on a loop, and an MP4 is many times smaller than a GIF of the same clip. Already have a GIF? The GIF to MP4 page turns it into a video.",
            ],
          },
        ],
        tips: [
          "Keep GIFs under 10 seconds. Every extra second adds a lot to the file size.",
          "A width of 480 px is enough for chats and forums and keeps the file small.",
          "10 to 15 frames per second looks smooth for most clips and is much smaller than 30.",
          "GIFs have no sound, so add a short text caption if the audio carried the joke.",
        ],
        faqs: [
          { q: "Is the video to GIF converter free?", a: "Yes. You can make as many GIFs as you like, with no account and no watermark." },
          { q: "Why is my GIF file so large?", a: "GIF is an old format that stores every frame as a full picture. Make the clip shorter, lower the width to 480 px or less and drop the frame rate to 10 or 15. That usually cuts the size a lot." },
          { q: "Does the GIF keep the sound of the video?", a: "No. The GIF format can't hold audio. If you need sound, export an MP4 instead, which most chat apps play on a loop too." },
          { q: "Is there a length or size limit for video to GIF?", a: "AngCut sets no limit. The real limit is your computer's memory, and long GIFs get very large, so short clips work best." },
          { q: "Is my video uploaded when I make a GIF?", a: "No. AngCut reads and converts the video in your browser. Nothing is uploaded." },
          { q: "Can I turn a video into a GIF on my phone?", a: "Yes. The editor works on phones and tablets. Trim the clip, press Export and GIF is already selected." },
          { q: "Which video formats can I convert to GIF?", a: "MP4, MOV, WebM and MKV, as long as your browser can decode the video inside. Recent Chrome, Edge, Safari 17+ and Firefox 130+ work." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو په GIF",
        title: "ویډیو په GIF بدلول، وړیا او پرته له واټرمارک",
        description: "د خپلې ویډیو یوه برخه په وړیا ډول په GIF بدله کړئ. پلنوالی او د فریم کچه وټاکئ او GIF پرته له واټرمارک ښکته کړئ. ویډیو هېڅ ځای ته نه اپلوډ کېږي.",
        eyebrow: "ویډیو په GIF",
        h1: "له هرې ویډیو څخه وړیا GIF جوړ کړئ",
        intro: "هغه څو ثانیې چې غواړئ وټاکئ، پلنوالی او د فریم کچه یې برابره کړئ، او داسې GIF جوړ کړئ چې په چټ، اسنادو او فورمونو کې یې شریک کړئ. ستاسو ویډیو ستاسو په وسیله کې پاتې کېږي.",
        cta: "GIF جوړ کړئ",
        steps: [
          { title: "ویډیو راوړئ", body: "د MP4، MOV، WebM یا MKV فایل AngCut ته کش کړئ، یا یې له کمپیوټر څخه وټاکئ. فایل سمدستي په تایم‌لاین کې ځای نیسي." },
          { title: "هغه برخه وټاکئ چې غواړئ یې", body: "د کلیپ څنډې کش کړئ او لنډ یې کړئ، یا د پیل او پای ټکي وټاکئ څو یوازې همغه برخه GIF ته ولاړه شي. مخکې له دې کولی شئ کلیپ کراپ کړئ یا متن ورته ورزیات کړئ." },
          { title: "GIF ایکسپورټ کړئ", body: "ایکسپورټ له مخکې په GIF برابر دی. پلنوالی او د فریم کچه وټاکئ، د فایل اټکلي اندازه وګورئ، بیا «ایکسپورټ کړئ» او فایل ښکته کړئ." },
        ],
        features: [
          { icon: "sliders", title: "پلنوالی او د فریم کچه", body: "وټاکئ چې GIF څومره پلن وي او په هره ثانیه کې څو فریمه ولري. کوچنۍ شمېرې کوچنی فایل جوړوي." },
          { icon: "scissors", title: "یوازې یوه برخه ایکسپورټ کړئ", body: "په تایم‌لاین کې د پیل او پای ټکي کېږدئ، AngCut به یوازې همغه برخه په GIF بدله کړي." },
          { icon: "type", title: "لومړی لیکنه ورزیاته کړئ", body: "د 16 وړیا فونټونو، څنډې او سیوري په مرسته پر کلیپ متن ولیکئ، څو GIF خپله خبره ښه ورسوي." },
          { icon: "crop", title: "یوازې اصلي برخه وساتئ", body: "اضافي څنډې پرې کړئ او هغه برخه وساتئ چې مهمه ده. مربع او عمودي اندازې هم کار کوي." },
          { icon: "lock", title: "هېڅ اپلوډ نشته", body: "GIF ستاسو په براوزر کې جوړېږي. ستاسو ویډیو هېڅکله سرور ته نه لېږل کېږي." },
        ],
        guide: [
          {
            title: "ولې GIF لوی کېږي، او څنګه یې کوچنی وساتو",
            paragraphs: [
              "GIF یوه زړه بڼه ده چې هر فریم د یو بشپړ انځور په توګه له محدودو رنګونو سره ساتي، نو تر MP4 ډېره کمزورې ده. درې شیان یې اندازه ټاکي: د کلیپ اوږدوالی، د هغه پلنوالی او دا چې په یوه ثانیه کې څو فریمه لوبوي.",
              "کلیپ تر ۱۰ ثانیو لنډ وساتئ، د چټ او فورمونو لپاره پلنوالی 480 px کړئ، او په ثانیه کې ۱۰ تر ۱۵ فریمه وکاروئ. دا درې ګډ معمولاً یو ډېر لوی GIF داسې کوچنی کوي چې هر چېرې یې شریک کړای شئ. مخکې له خوندي کولو د ایکسپورټ په کړکۍ کې اټکلي اندازه وګورئ.",
            ],
          },
          {
            title: "GIF دې ستاسو خبره ووایي",
            paragraphs: [
              "GIF غږ نه لري، نو که ټوکه یا پیغام په غږ کې و، د ۱۶ وړیا فونټونو له یوه سره لنډ کپشن ورزیات کړئ، له څنډې یا سیوري سره څو په هر شالید کې ولوستل شي. څنډې یې کراپ کړئ څو سترګه په اصلي پېښه پاتې شي.",
              "که غږ مو پکار وي یا GIF لا هم لوی وي، پر ځای یې MP4 ایکسپورټ کړئ: ډېری چټ اپونه لنډې ویډیوګانې تکراري لوبوي، او MP4 د همغه کلیپ له GIF څخه څو ځله کوچنی دی. GIF لرئ؟ د GIF to MP4 پاڼه یې په ویډیو بدلوي.",
            ],
          },
        ],
        tips: [
          "GIF تر 10 ثانیو لنډ وساتئ. هره اضافي ثانیه د فایل اندازه ډېره لویوي.",
          "د چټ او فورمونو لپاره 480 px پلنوالی بس دی او فایل کوچنی ساتي.",
          "په ثانیه کې له 10 تر 15 فریمونو د ډېرو کلیپونو لپاره ښه ښکاري او له 30 فریمونو ډېر کوچنی فایل جوړوي.",
          "GIF غږ نه لري، نو که د کلیپ خوند په غږ کې و، یو لنډ متن ورته ورزیات کړئ.",
        ],
        faqs: [
          { q: "ایا ویډیو په GIF بدلول وړیا دي؟", a: "هو. هر څومره GIF چې غواړئ جوړولی یې شئ، پرته له حساب او پرته له واټرمارک." },
          { q: "زما GIF فایل ولې دومره لوی دی؟", a: "GIF یوه زړه بڼه ده چې هر فریم یې د یو بشپړ انځور په توګه ساتي. کلیپ لنډ کړئ، پلنوالی 480 px یا تر هغه کم کړئ او د فریم کچه 10 یا 15 ته راټیټه کړئ. دا معمولاً اندازه ډېره کموي." },
          { q: "ایا GIF د ویډیو غږ ساتي؟", a: "نه. د GIF بڼه غږ نه شي ساتلی. که غږ ته اړتیا لرئ، MP4 ایکسپورټ کړئ؛ ډېری چټ اپونه هغه هم په تکرار سره چلوي." },
          { q: "ایا د ویډیو له GIF ته د بدلولو لپاره د اوږدوالي یا اندازې کوم حد شته؟", a: "AngCut هېڅ حد نه ټاکي. اصلي حد د ستاسو د کمپیوټر حافظه ده، او اوږده GIF ډېر لوی کېږي، نو لنډ کلیپونه ښه دي." },
          { q: "ایا د GIF جوړولو پر مهال زما ویډیو اپلوډ کېږي؟", a: "نه. AngCut ویډیو ستاسو په براوزر کې لولي او بدلوي. هېڅ شی نه اپلوډ کېږي." },
          { q: "ایا په موبایل کې ویډیو په GIF بدلولی شم؟", a: "هو. اېډیټر په موبایل او ټابلېټ کار کوي. کلیپ لنډ کړئ، اېکسپورټ ووهئ او GIF دمخه ټاکل شوی دی." },
          { q: "کومې ویډیو بڼې په GIF بدلولی شم؟", a: "MP4، MOV، WebM او MKV، په دې شرط چې ستاسو براوزر یې دننه ویډیو پرانیستلی شي. د Chrome، Edge، Safari 17+ او Firefox 130+ نوې نسخې کار کوي." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "ویدیو به GIF",
        title: "تبدیل ویدیو به GIF، رایگان و بدون واترمارک",
        description: "بخشی از ویدیوی خود را رایگان به GIF تبدیل کنید. پهنا و تعداد فریم را انتخاب کنید و GIF را بدون واترمارک دانلود کنید. ویدیو به هیچ جا آپلود نمی‌شود.",
        eyebrow: "ویدیو به GIF",
        h1: "از هر ویدیو رایگان GIF بسازید",
        intro: "چند ثانیه‌ای را که می‌خواهید انتخاب کنید، پهنا و تعداد فریم را تنظیم کنید و GIF بسازید که در چت، اسناد و انجمن‌ها بفرستید. ویدیوی شما روی دستگاه خودتان می‌ماند.",
        cta: "GIF بسازید",
        steps: [
          { title: "ویدیو را بیاورید", body: "فایل MP4، MOV، WebM یا MKV را به AngCut بکشید یا از کمپیوتر انتخاب کنید. فایل مستقیم روی تایم‌لاین می‌رود." },
          { title: "بخش دلخواه را انتخاب کنید", body: "لبه‌های کلیپ را بکشید تا کوتاه شود، یا نقطه شروع و پایان بگذارید تا فقط همان بخش به GIF برود. پیش از آن می‌توانید کلیپ را برش دهید یا متن بیفزایید." },
          { title: "خروجی GIF بگیرید", body: "خروجی از قبل روی GIF تنظیم است. پهنا و تعداد فریم را انتخاب کنید، اندازه تخمینی فایل را ببینید، بعد خروجی بگیرید و فایل را دانلود کنید." },
        ],
        features: [
          { icon: "sliders", title: "پهنا و تعداد فریم", body: "تعیین کنید GIF چقدر پهن باشد و در هر ثانیه چند فریم داشته باشد. عددهای کمتر فایل کوچک‌تر می‌دهند." },
          { icon: "scissors", title: "خروجی فقط یک بخش", body: "روی تایم‌لاین نقطه شروع و پایان بگذارید تا AngCut فقط همان بخش را به GIF تبدیل کند." },
          { icon: "type", title: "اول نوشته بیفزایید", body: "با 16 فونت رایگان، حاشیه و سایه روی کلیپ متن بنویسید تا GIF منظور شما را برساند." },
          { icon: "crop", title: "فقط بخش اصلی را نگه دارید", body: "لبه‌های اضافی را ببرید و بخش مهم را نگه دارید. اندازه مربع و عمودی هم کار می‌کند." },
          { icon: "lock", title: "بدون آپلود", body: "GIF در مرورگر شما ساخته می‌شود. ویدیوی شما هرگز به سرور فرستاده نمی‌شود." },
        ],
        guide: [
          {
            title: "چرا GIF بزرگ می‌شود و چطور کوچک نگهش داریم",
            paragraphs: [
              "GIF قالبی قدیمی است که هر فریم را به شکل یک تصویر کامل با تعداد محدودی رنگ نگه می‌دارد، پس بسیار کم‌بازده‌تر از MP4 است. سه چیز اندازه را تعیین می‌کند: طول کلیپ، عرض آن و این‌که در هر ثانیه چند فریم پخش می‌کند.",
              "کلیپ را زیر ۱۰ ثانیه نگه دارید، برای چت و انجمن‌ها عرض را 480 px بگذارید و ۱۰ تا ۱۵ فریم در ثانیه استفاده کنید. این سه با هم معمولاً یک GIF خیلی بزرگ را آن‌قدر کوچک می‌کنند که هر جا بشود فرستاد. پیش از ذخیره، تخمین اندازه را در پنجره خروجی ببینید.",
            ],
          },
          {
            title: "GIF حرف شما را بزند",
            paragraphs: [
              "GIF صدا ندارد، پس اگر شوخی یا پیام در صدا بود، با یکی از ۱۶ فونت رایگان یک زیرنویس کوتاه بگذارید، با خط دور یا سایه تا روی هر پس‌زمینه‌ای خوانا بماند. لبه‌ها را برش دهید تا چشم روی اصل ماجرا بماند.",
              "اگر صدا لازم دارید یا GIF هنوز بزرگ است، به جایش MP4 خروجی بگیرید: بیشتر برنامه‌های چت ویدیوهای کوتاه را تکراری پخش می‌کنند و MP4 چندین برابر از GIF همان کلیپ کوچک‌تر است. GIF دارید؟ صفحه GIF to MP4 آن را به ویدیو تبدیل می‌کند.",
            ],
          },
        ],
        tips: [
          "GIF را کمتر از 10 ثانیه نگه دارید. هر ثانیه اضافی اندازه فایل را خیلی بالا می‌برد.",
          "برای چت و انجمن‌ها پهنای 480 px کافی است و فایل را کوچک نگه می‌دارد.",
          "10 تا 15 فریم در ثانیه برای بیشتر کلیپ‌ها روان دیده می‌شود و از 30 فریم خیلی کوچک‌تر است.",
          "GIF صدا ندارد، پس اگر مزه کلیپ در صدایش بود، یک متن کوتاه رویش بنویسید.",
        ],
        faqs: [
          { q: "آیا تبدیل ویدیو به GIF رایگان است؟", a: "بله. هر قدر GIF که بخواهید می‌سازید، بدون حساب و بدون واترمارک." },
          { q: "چرا فایل GIF من این قدر بزرگ است؟", a: "GIF یک فارمت قدیمی است که هر فریم را مثل یک عکس کامل نگه می‌دارد. کلیپ را کوتاه کنید، پهنا را 480 px یا کمتر بگذارید و تعداد فریم را به 10 یا 15 برسانید. معمولاً اندازه خیلی کم می‌شود." },
          { q: "آیا GIF صدای ویدیو را نگه می‌دارد؟", a: "نه. فارمت GIF صدا را نگه نمی‌دارد. اگر صدا لازم دارید، MP4 خروجی بگیرید؛ بیشتر برنامه‌های چت آن را هم پشت سر هم پخش می‌کنند." },
          { q: "آیا برای تبدیل ویدیو به GIF محدودیت طول یا اندازه وجود دارد؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. محدودیت اصلی حافظه کمپیوتر شماست، و GIF طولانی خیلی بزرگ می‌شود، پس کلیپ کوتاه بهتر است." },
          { q: "آیا هنگام ساختن GIF ویدیوی من آپلود می‌شود؟", a: "نه. AngCut ویدیو را در مرورگر شما می‌خواند و تبدیل می‌کند. هیچ چیزی آپلود نمی‌شود." },
          { q: "آیا با موبایل می‌توانم ویدیو را به GIF تبدیل کنم؟", a: "بله. ویرایشگر روی موبایل و تبلت کار می‌کند. کلیپ را کوتاه کنید، خروجی را بزنید؛ GIF از قبل انتخاب شده است." },
          { q: "کدام فارمت‌های ویدیو را می‌توانم به GIF تبدیل کنم؟", a: "MP4، MOV، WebM و MKV، به شرطی که مرورگر شما ویدیوی داخل آن را باز کرده بتواند. نسخه‌های تازه Chrome، Edge، Safari 17+ و Firefox 130+ کار می‌کنند." },
        ],
      },
    },
  },
  {
    slug: "video-converter",
    tool: "convert",
    icon: "repeat",
    updated: "2026-12-06",
    related: ["gif-to-mp4", "compress-video", "video-to-mp3", "video-to-gif", "resize-video", "trim-video"],
    copy: {
      en: {
        navTitle: "Video converter",
        title: "Free Video Converter: MOV to MP4, WebM to MP4",
        description: "Convert MOV, WebM and MKV to MP4, or MP4 to WebM, free in your browser. No watermark, no account, and your files are never uploaded to a server.",
        eyebrow: "Video converter",
        h1: "Convert videos to MP4 or WebM, free",
        intro: "Open a MOV, WebM, MKV or MP4 file and save it as MP4 or WebM. You can also change the resolution and frame rate on the way.",
        cta: "Convert a video",
        steps: [
          { title: "Import the file", body: "Drag your MOV, WebM, MKV or MP4 file into AngCut. It opens on the timeline, ready to export." },
          { title: "Pick the output format", body: "Choose MP4 (H.264 video, AAC sound) for the widest support, or WebM (VP9 video, Opus sound) for the web. Set resolution, frame rate and quality if you like." },
          { title: "Export and download", body: "Press export, watch the progress, and download the new file. You can cancel at any time." },
        ],
        features: [
          { icon: "file-video", title: "MP4 that plays everywhere", body: "MP4 with H.264 and AAC opens on phones, TVs, WhatsApp, YouTube and almost every editor." },
          { icon: "globe", title: "WebM for websites", body: "Export WebM with VP9 and Opus when you want a file for a web page." },
          { icon: "sliders", title: "Resolution, frame rate, quality", body: "Change to 480p, 720p, 1080p, 1440p or 4K, pick 24 to 60 fps, and choose smaller file, balanced or high quality." },
          { icon: "file-down", title: "Size estimate before you export", body: "See roughly how big the file will be, so you can lower the quality if it's too large." },
          { icon: "lock", title: "Files stay on your device", body: "The conversion runs in your browser. Nothing is uploaded and there's no queue." },
        ],
        tips: [
          "Pick MP4 if you're not sure. It's the format almost every phone and app accepts.",
          "iPhone videos are usually MOV. Convert them to MP4 before sending them to people on Android or Windows.",
          "Keep the same resolution and frame rate as the original unless you need a smaller file.",
          "If you only need the sound, use video to MP3 instead of converting the whole video.",
        ],
        faqs: [
          { q: "Can I convert MOV to MP4 for free?", a: "Yes. Import the MOV file, keep MP4 as the format and export. There's no watermark and no account." },
          { q: "Does converting a video to MP4 lower the quality?", a: "AngCut re-encodes the video, so it's not a perfect copy. With the high quality setting and the original resolution, most people can't see a difference." },
          { q: "Why does video conversion take a while?", a: "AngCut decodes and encodes every frame in your browser rather than just changing the file name. The time depends on the length of the video and the speed of your computer." },
          { q: "Can AngCut convert MKV and WebM files to MP4?", a: "Yes, when your browser can decode the video inside the file. Most MKV and WebM files with H.264, VP8 or VP9 video work in recent browsers." },
          { q: "Is there a file size limit for the video converter?", a: "AngCut sets no limit. Very large files are limited by your computer's memory and the free space the browser can use." },
          { q: "Are my videos uploaded when I convert them?", a: "No. The file is read and converted in your browser and never leaves your device." },
          { q: "Which formats can the video converter export to?", a: "Video: MP4 (H.264 + AAC) and WebM (VP9 + Opus). Sound only: MP3, WAV, M4A and OGG. You can also save a GIF or a still frame as PNG or JPG." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو بدلوونکی",
        title: "وړیا ویډیو بدلوونکی: MOV په MP4، WebM په MP4",
        description: "MOV، WebM او MKV فایلونه په MP4، یا MP4 په WebM په وړیا ډول په براوزر کې بدل کړئ. نه واټرمارک، نه حساب، او ستاسو فایلونه هېڅکله نه اپلوډ کېږي.",
        eyebrow: "ویډیو بدلوونکی",
        h1: "ویډیوګانې په وړیا ډول په MP4 یا WebM بدلې کړئ",
        intro: "د MOV، WebM، MKV یا MP4 فایل پرانیزئ او د MP4 یا WebM په بڼه یې خوندي کړئ. په همدې وخت کې د ویډیو کیفیت او د فریم کچه هم بدلولی شئ.",
        cta: "ویډیو بدله کړئ",
        steps: [
          { title: "فایل راوړئ", body: "خپل MOV، WebM، MKV یا MP4 فایل AngCut ته کش کړئ. فایل په تایم‌لاین کې پرانیستل کېږي او ایکسپورټ ته چمتو وي." },
          { title: "د وتلو بڼه وټاکئ", body: "د ډېر ملاتړ لپاره MP4 (H.264 ویډیو، AAC غږ)، یا د وېب لپاره WebM (VP9 ویډیو، Opus غږ) وټاکئ. که غواړئ، کیفیت، د فریم کچه او ریزولوشن هم برابر کړئ." },
          { title: "ایکسپورټ او ښکته یې کړئ", body: "«ایکسپورټ کړئ» ووهئ، پرمختګ وګورئ او نوی فایل ښکته کړئ. هر وخت یې لغوه کولی شئ." },
        ],
        features: [
          { icon: "file-video", title: "MP4 چې هر ځای چلېږي", body: "د H.264 او AAC سره MP4 په موبایل، تلویزیون، WhatsApp، YouTube او نږدې په هر ایډیټر کې پرانیستل کېږي." },
          { icon: "globe", title: "WebM د وېب پاڼو لپاره", body: "کله چې د وېب پاڼې لپاره فایل غواړئ، د VP9 او Opus سره WebM ایکسپورټ کړئ." },
          { icon: "sliders", title: "ریزولوشن، د فریم کچه، کیفیت", body: "480p، 720p، 1080p، 1440p یا 4K وټاکئ، له 24 تر 60 فریمه، او «کوچنی فایل»، «متوازن» یا «لوړ کیفیت» وټاکئ." },
          { icon: "file-down", title: "له ایکسپورټ مخکې د اندازې اټکل", body: "وګورئ چې فایل به نږدې څومره لوی وي، څو که ډېر لوی و، کیفیت یې کم کړئ." },
          { icon: "lock", title: "فایلونه ستاسو په وسیله کې پاتې کېږي", body: "بدلون ستاسو په براوزر کې کېږي. هېڅ شی نه اپلوډ کېږي او د انتظار لیکه نشته." },
        ],
        tips: [
          "که ډاډه نه یاست، MP4 وټاکئ. دا هغه بڼه ده چې نږدې هر موبایل او اپ یې مني.",
          "د iPhone ویډیوګانې معمولاً MOV وي. مخکې له دې چې د Android یا Windows کاروونکو ته یې ولېږئ، په MP4 یې بدلې کړئ.",
          "که کوچنی فایل ته اړتیا نه لرئ، ریزولوشن او د فریم کچه د اصلي فایل په شان پرېږدئ.",
          "که یوازې غږ ته اړتیا لرئ، ټوله ویډیو مه بدلوئ؛ د ویډیو څخه MP3 وسیله وکاروئ.",
        ],
        faqs: [
          { q: "ایا MOV په وړیا ډول په MP4 بدلولی شم؟", a: "هو. د MOV فایل راوړئ، MP4 بڼه پرېږدئ او ایکسپورټ یې کړئ. نه واټرمارک شته او نه حساب ته اړتیا." },
          { q: "ایا ویډیو په MP4 بدلول کیفیت کموي؟", a: "AngCut ویډیو بیا انکوډ کوي، نو بالکل عین کاپي نه ده. د «لوړ کیفیت» او اصلي ریزولوشن سره ډېری خلک توپیر نه شي لیدلی." },
          { q: "د ویډیو بدلول ولې وخت نیسي؟", a: "AngCut ستاسو په براوزر کې هر فریم پرانیزي او بیا انکوډ کوي، یوازې د فایل نوم نه بدلوي. وخت د ویډیو په اوږدوالي او ستاسو د کمپیوټر په چټکتیا پورې اړه لري." },
          { q: "ایا AngCut د MKV او WebM فایلونه په MP4 بدلولی شي؟", a: "هو، که ستاسو براوزر د فایل دننه ویډیو پرانیستلی شي. ډېری MKV او WebM فایلونه چې H.264، VP8 یا VP9 ویډیو لري په نویو براوزرونو کې کار کوي." },
          { q: "ایا د ویډیو بدلوونکي لپاره د فایل د اندازې حد شته؟", a: "AngCut هېڅ حد نه ټاکي. ډېر لوی فایلونه د ستاسو د کمپیوټر حافظې او د براوزر د خالي ځای له مخې محدودېږي." },
          { q: "ایا د بدلولو پر مهال زما ویډیوګانې اپلوډ کېږي؟", a: "نه. فایل ستاسو په براوزر کې لوستل کېږي او بدلېږي او هېڅکله ستاسو له وسیلې نه وځي." },
          { q: "ویډیو بدلوونکی په کومو بڼو ایکسپورټ کولی شي؟", a: "ویډیو: MP4 (H.264 + AAC) او WebM (VP9 + Opus). یوازې غږ: MP3، WAV، M4A او OGG. همدارنګه GIF یا یو ولاړ انځور د PNG یا JPG په بڼه خوندي کولی شئ." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "تبدیل‌کننده ویدیو",
        title: "تبدیل‌کننده رایگان ویدیو: MOV به MP4، WebM به MP4",
        description: "فایل‌های MOV، WebM و MKV را به MP4، یا MP4 را به WebM رایگان در مرورگر تبدیل کنید. بدون واترمارک، بدون حساب، و فایل‌ها هرگز آپلود نمی‌شوند.",
        eyebrow: "تبدیل‌کننده ویدیو",
        h1: "ویدیوها را رایگان به MP4 یا WebM تبدیل کنید",
        intro: "فایل MOV، WebM، MKV یا MP4 را باز کنید و به شکل MP4 یا WebM ذخیره کنید. در همین حین می‌توانید رزولوشن و تعداد فریم را هم تغییر دهید.",
        cta: "ویدیو را تبدیل کنید",
        steps: [
          { title: "فایل را بیاورید", body: "فایل MOV، WebM، MKV یا MP4 خود را به AngCut بکشید. فایل روی تایم‌لاین باز می‌شود و آماده خروجی است." },
          { title: "فارمت خروجی را انتخاب کنید", body: "برای پشتیبانی بیشتر MP4 (ویدیوی H.264، صدای AAC) یا برای وب WebM (ویدیوی VP9، صدای Opus) را انتخاب کنید. اگر بخواهید رزولوشن، تعداد فریم و کیفیت را هم تنظیم کنید." },
          { title: "خروجی بگیرید و دانلود کنید", body: "خروجی بگیرید، پیشرفت کار را ببینید و فایل تازه را دانلود کنید. هر وقت بخواهید می‌توانید لغوش کنید." },
        ],
        features: [
          { icon: "file-video", title: "MP4 که همه جا پخش می‌شود", body: "MP4 با H.264 و AAC در موبایل، تلویزیون، WhatsApp، YouTube و تقریباً هر ویرایشگری باز می‌شود." },
          { icon: "globe", title: "WebM برای ویب‌سایت", body: "وقتی فایل برای صفحه وب لازم دارید، WebM با VP9 و Opus خروجی بگیرید." },
          { icon: "sliders", title: "رزولوشن، تعداد فریم، کیفیت", body: "480p، 720p، 1080p، 1440p یا 4K، از 24 تا 60 فریم، و «فایل کوچک‌تر»، «متوازن» یا «کیفیت بالا» را انتخاب کنید." },
          { icon: "file-down", title: "تخمین اندازه پیش از خروجی", body: "ببینید فایل تقریباً چقدر بزرگ می‌شود تا اگر زیاد بود، کیفیت را پایین بیاورید." },
          { icon: "lock", title: "فایل‌ها روی دستگاه شما می‌مانند", body: "تبدیل در مرورگر شما انجام می‌شود. هیچ چیزی آپلود نمی‌شود و نوبت انتظار ندارد." },
        ],
        tips: [
          "اگر مطمئن نیستید، MP4 را انتخاب کنید. تقریباً هر موبایل و برنامه‌ای آن را می‌پذیرد.",
          "ویدیوهای iPhone معمولاً MOV هستند. پیش از فرستادن برای کسانی که Android یا Windows دارند، آن‌ها را به MP4 تبدیل کنید.",
          "اگر فایل کوچک‌تر لازم ندارید، رزولوشن و تعداد فریم را مثل فایل اصلی بگذارید.",
          "اگر فقط صدا را لازم دارید، کل ویدیو را تبدیل نکنید؛ ابزار ویدیو به MP3 را به کار ببرید.",
        ],
        faqs: [
          { q: "آیا می‌توانم MOV را رایگان به MP4 تبدیل کنم؟", a: "بله. فایل MOV را بیاورید، فارمت MP4 را نگه دارید و خروجی بگیرید. نه واترمارک دارد و نه حساب لازم است." },
          { q: "آیا تبدیل ویدیو به MP4 کیفیت را کم می‌کند؟", a: "AngCut ویدیو را دوباره انکود می‌کند، پس کاپی کاملاً یکسان نیست. با «کیفیت بالا» و رزولوشن اصلی، بیشتر مردم فرقی نمی‌بینند." },
          { q: "چرا تبدیل ویدیو وقت می‌گیرد؟", a: "AngCut هر فریم را در مرورگر شما باز و دوباره انکود می‌کند، نه این که فقط نام فایل را عوض کند. وقت آن به طول ویدیو و سرعت کمپیوتر شما بستگی دارد." },
          { q: "آیا AngCut فایل‌های MKV و WebM را به MP4 تبدیل می‌کند؟", a: "بله، اگر مرورگر شما ویدیوی داخل فایل را باز کرده بتواند. بیشتر فایل‌های MKV و WebM با ویدیوی H.264، VP8 یا VP9 در مرورگرهای تازه کار می‌کنند." },
          { q: "آیا تبدیل‌کننده ویدیو محدودیت اندازه فایل دارد؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. فایل‌های خیلی بزرگ را حافظه کمپیوتر و جای خالی‌ای که مرورگر می‌تواند به کار ببرد محدود می‌کند." },
          { q: "آیا هنگام تبدیل، ویدیوهای من آپلود می‌شوند؟", a: "نه. فایل در مرورگر شما خوانده و تبدیل می‌شود و هرگز از دستگاه شما بیرون نمی‌رود." },
          { q: "تبدیل‌کننده ویدیو به کدام فارمت‌ها خروجی می‌دهد؟", a: "ویدیو: MP4 (H.264 + AAC) و WebM (VP9 + Opus). فقط صدا: MP3، WAV، M4A و OGG. همچنین می‌توانید GIF یا یک فریم ثابت را به شکل PNG یا JPG ذخیره کنید." },
        ],
      },
    },
  },
  {
    slug: "trim-video",
    tool: "trim",
    icon: "scissors",
    updated: "2026-12-06",
    related: ["cut-video", "merge-videos", "crop-video", "video-to-gif", "compress-video"],
    copy: {
      en: {
        navTitle: "Trim video",
        title: "Trim Video Online Free, No Watermark",
        description: "Trim the start and end of a video for free in your browser. Drag the clip edges, split with S, and export an MP4 with no watermark and no upload.",
        eyebrow: "Trim video",
        h1: "Trim a video online, free",
        intro: "Cut the slow start and the extra seconds at the end. Drag the edges of the clip, check the result and save it as MP4 or WebM.",
        cta: "Trim a video",
        steps: [
          { title: "Open your video", body: "Drag an MP4, MOV, WebM or MKV file into AngCut. It lands on the timeline with a short guide for trimming." },
          { title: "Drag the edges", body: "Drag the left edge of the clip to where it should start and the right edge to where it should end. To cut at an exact frame, move the playhead there and press S to split." },
          { title: "Export", body: "Pick MP4 or WebM, keep the original resolution, and export. Only the part you kept is saved." },
        ],
        features: [
          { icon: "scissors", title: "Trim from either edge", body: "Drag the start or end of a clip. The removed part isn't lost: drag the edge back to bring it back." },
          { icon: "split", title: "Split at the playhead", body: "Press S to split the clip where the playhead is, then delete the piece you don't want." },
          { icon: "timer", title: "Frame-by-frame stepping", body: "Step one frame at a time to find the exact moment to cut, with snapping on or off." },
          { icon: "file-down", title: "Export just a range", body: "Set in and out points and export only that part, without touching the rest of the project." },
          { icon: "shield", title: "No watermark, no account", body: "Your trimmed video is clean. You don't need to sign up to edit or export." },
        ],
        guide: [
          {
            title: "Trimming versus cutting out the middle",
            paragraphs: [
              "Trimming means shortening a clip from its start or its end: drag the left edge to the moment the video should begin and the right edge to where it should stop. Nothing is deleted from your file, so if you drag too far you can drag the edge back and the frames return.",
              "To remove a part from the middle, move the playhead to where the unwanted part starts and press S, move to where it ends and press S again, then select the piece in between and delete it. Ripple delete closes the gap so the next part starts right away.",
            ],
          },
          {
            title: "Getting the cut exactly right",
            paragraphs: [
              "Zoom in on the timeline before you trim, so a small drag moves only a few frames, and step one frame at a time to find the exact moment. Turn snapping off if the edge keeps jumping to a nearby clip or the playhead.",
              "When the timeline looks right, export at the original resolution to keep the quality. If you only need one part of a longer project, set in and out points and export just that range. Ctrl+Z (Cmd+Z on Mac) undoes any step, up to 200 of them.",
            ],
          },
        ],
        tips: [
          "Zoom in on the timeline before you trim so a small drag moves only a few frames.",
          "Use ripple delete after a split to close the gap, so the next part starts right away.",
          "Made a mistake? Press Ctrl+Z (Cmd+Z on Mac). AngCut keeps up to 200 undo steps.",
          "Press ? to see all keyboard shortcuts while you work.",
        ],
        faqs: [
          { q: "How do I trim the start and end of a video?", a: "Drag the left edge of the clip on the timeline to the new start and the right edge to the new end, then export. You can also move the playhead and press S to split at an exact frame." },
          { q: "Does trimming a video reduce its quality?", a: "The trimmed part is re-encoded on export. Keep the original resolution and choose high quality, and the result looks the same to most eyes." },
          { q: "Can I trim a video without a watermark?", a: "Yes. AngCut never adds a watermark, and there's no paid version that removes one." },
          { q: "Is there a size limit for trimming long videos?", a: "AngCut sets no limit. Long or 4K videos depend on your computer's memory and the browser storage on your device." },
          { q: "Is my video uploaded when I trim it?", a: "No. Trimming and export happen in your browser. Your file stays on your device." },
          { q: "How long does it take to export a trimmed video?", a: "It depends on how long the kept part is, the resolution and your computer. A progress bar shows how far it is, and you can cancel." },
          { q: "Can I trim a video on my phone with AngCut?", a: "Yes. On a phone, drag the clip's edges on the timeline and pinch to zoom in for a closer cut. For trimming to the exact frame, a mouse or trackpad is still easier." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو لنډول",
        title: "ویډیو آنلاین لنډ کړئ، وړیا او پرته له واټرمارک",
        description: "د ویډیو پیل او پای په وړیا ډول په براوزر کې لنډ کړئ. د کلیپ څنډې کش کړئ، په S یې ووېشئ او پرته له واټرمارک او اپلوډ MP4 ایکسپورټ کړئ.",
        eyebrow: "ویډیو لنډول",
        h1: "ویډیو په وړیا ډول آنلاین لنډه کړئ",
        intro: "د ویډیو ورو پیل او په پای کې اضافي ثانیې لرې کړئ. د کلیپ څنډې کش کړئ، پایله وګورئ او د MP4 یا WebM په بڼه یې خوندي کړئ.",
        cta: "ویډیو لنډه کړئ",
        steps: [
          { title: "ویډیو پرانیزئ", body: "د MP4، MOV، WebM یا MKV فایل AngCut ته کش کړئ. فایل په تایم‌لاین کې ځای نیسي او د لنډولو یو لنډ لارښود ورسره ښکاري." },
          { title: "څنډې کش کړئ", body: "د کلیپ کیڼه څنډه هغه ځای ته کش کړئ چې باید له هغه ځایه پیل شي، او ښۍ څنډه هغه ځای ته چې باید پای ته ورسېږي. د یو دقیق فریم لپاره، د لوبولو کرښه هلته یوسئ او S ووهئ." },
          { title: "ایکسپورټ کړئ", body: "MP4 یا WebM وټاکئ، اصلي ریزولوشن پرېږدئ او «ایکسپورټ کړئ». یوازې هغه برخه خوندي کېږي چې تاسو ساتلې ده." },
        ],
        features: [
          { icon: "scissors", title: "له دواړو خواوو لنډول", body: "د کلیپ پیل یا پای کش کړئ. لرې شوې برخه نه ورکېږي: څنډه بېرته کش کړئ او بېرته راځي." },
          { icon: "split", title: "د لوبولو پر کرښه وېشل", body: "S ووهئ څو کلیپ په هماغه ځای کې ووېشل شي چې د لوبولو کرښه ده، بیا هغه ټوټه ړنګه کړئ چې نه یې غواړئ." },
          { icon: "timer", title: "فریم په فریم مخکې تګ", body: "یو یو فریم مخکې ولاړ شئ څو د پرې کولو دقیقه شېبه پیدا کړئ؛ سنیپ کول روښانه یا بند کولی شئ." },
          { icon: "file-down", title: "یوازې یوه برخه ایکسپورټ کړئ", body: "د پیل او پای ټکي وټاکئ او یوازې همغه برخه ایکسپورټ کړئ، پرته له دې چې پاتې پروژې ته لاس ور وړئ." },
          { icon: "shield", title: "نه واټرمارک، نه حساب", body: "ستاسو لنډه شوې ویډیو پاکه ده. د ایډیټ یا ایکسپورټ لپاره نوم لیکنې ته اړتیا نشته." },
        ],
        guide: [
          {
            title: "لنډول او له منځه د یوې برخې لرې کول",
            paragraphs: [
              "لنډول یعنې کلیپ له پیل یا پای څخه لنډول: کیڼه څنډه هغه شېبې ته کش کړئ چې ویډیو باید پرې پیل شي، او ښۍ څنډه هغه ځای ته چې باید ودرېږي. ستاسو له فایل څخه هېڅ نه ړنګېږي، که مو ډېر کش کړل، څنډه بېرته کش کړئ او فریمونه بېرته راځي.",
              "د منځنۍ برخې د لرې کولو لپاره، د لوبولو کرښه د ناغوښتې برخې پیل ته یوسئ او S ووهئ، بیا یې پای ته یوسئ او بیا S ووهئ، وروسته منځنۍ ټوټه وټاکئ او ړنګه یې کړئ. Ripple delete تشه تړي څو بله برخه سمدستي پیل شي.",
            ],
          },
          {
            title: "د دقیق پرې کولو لارې",
            paragraphs: [
              "مخکې له لنډولو تایم‌لاین لوی کړئ، څو یو کوچنی کش یوازې څو فریمونه وخوځوي، او د سمې شېبې د موندلو لپاره فریم په فریم مخکې لاړ شئ. که څنډه د نږدې کلیپ یا د لوبولو کرښې خوا ته ټوپ وهي، snapping بند کړئ.",
              "کله چې تایم‌لاین سم ښکاره شو، په اصلي ریزولوشن ایکسپورټ وکړئ څو کیفیت وساتل شي. که د اوږدې پروژې یوازې یوه برخه غواړئ، د پیل او پای ټکي وټاکئ او یوازې همغه برخه ایکسپورټ کړئ. Ctrl+Z (په Mac کې Cmd+Z) هر ګام بېرته اخلي، تر ۲۰۰ ګامونو پورې.",
            ],
          },
        ],
        tips: [
          "له لنډولو مخکې تایم‌لاین لوی (زوم) کړئ، څو یو کوچنی کش یوازې څو فریمه وښوروي.",
          "له وېشلو وروسته «ripple delete» وکاروئ څو تش ځای وتړل شي او بله برخه سمدستي پیل شي.",
          "که تېروتنه مو وکړه، Ctrl+Z (په Mac کې Cmd+Z) ووهئ. AngCut تر 200 ګامونو پورې بېرته ګرځول ساتي.",
          "د کار پر مهال د ټولو کیبورډ لنډلارو د لیدو لپاره ? ووهئ.",
        ],
        faqs: [
          { q: "د ویډیو پیل او پای څنګه لنډ کړم؟", a: "په تایم‌لاین کې د کلیپ کیڼه څنډه نوي پیل ته او ښۍ څنډه نوي پای ته کش کړئ، بیا یې ایکسپورټ کړئ. همدارنګه کولی شئ د لوبولو کرښه یوسئ او په یو دقیق فریم کې د وېشلو لپاره S ووهئ." },
          { q: "ایا د ویډیو لنډول یې کیفیت کموي؟", a: "ساتل شوې برخه د ایکسپورټ پر مهال بیا انکوډ کېږي. اصلي ریزولوشن او «لوړ کیفیت» وټاکئ، پایله به د ډېرو خلکو په سترګو یو شان ښکاري." },
          { q: "ایا ویډیو پرته له واټرمارک لنډولی شم؟", a: "هو. AngCut هېڅکله واټرمارک نه اچوي، او داسې پیسه لرونکې نسخه نشته چې واټرمارک لرې کړي." },
          { q: "ایا د اوږدو ویډیوګانو د لنډولو لپاره د اندازې حد شته؟", a: "AngCut هېڅ حد نه ټاکي. اوږدې یا 4K ویډیوګانې ستاسو د کمپیوټر په حافظې او ستاسو په وسیله کې د براوزر په ذخیرې پورې اړه لري." },
          { q: "ایا د لنډولو پر مهال زما ویډیو اپلوډ کېږي؟", a: "نه. لنډول او ایکسپورټ ستاسو په براوزر کې کېږي. ستاسو فایل ستاسو په وسیله کې پاتې کېږي." },
          { q: "د لنډې شوې ویډیو ایکسپورټ څومره وخت نیسي؟", a: "دا د ساتل شوې برخې په اوږدوالي، ریزولوشن او ستاسو په کمپیوټر پورې اړه لري. د پرمختګ کرښه ښيي چې څومره پاتې دي، او لغوه کولی یې شئ." },
          { q: "ایا په موبایل کې د AngCut سره ویډیو لنډولی شم؟", a: "هو. په موبایل کې په ټایملاین د کلیپ څنډې راکاږئ او د نږدې پرې کولو لپاره په دوو ګوتو ټایملاین لوی کړئ. تر دقیق فرېم پورې لنډولو ته موږک یا ټچ پډ لا اسانه دی." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "کوتاه کردن ویدیو",
        title: "کوتاه کردن ویدیو آنلاین، رایگان و بدون واترمارک",
        description: "آغاز و پایان ویدیو را رایگان در مرورگر کوتاه کنید. لبه‌های کلیپ را بکشید، با S جدا کنید و MP4 را بدون واترمارک و بدون آپلود خروجی بگیرید.",
        eyebrow: "کوتاه کردن ویدیو",
        h1: "ویدیو را رایگان و آنلاین کوتاه کنید",
        intro: "شروع کند و ثانیه‌های اضافی آخر ویدیو را بردارید. لبه‌های کلیپ را بکشید، نتیجه را ببینید و به شکل MP4 یا WebM ذخیره کنید.",
        cta: "ویدیو را کوتاه کنید",
        steps: [
          { title: "ویدیو را باز کنید", body: "فایل MP4، MOV، WebM یا MKV را به AngCut بکشید. فایل روی تایم‌لاین می‌رود و یک رهنمای کوتاه برای کوتاه کردن نشان داده می‌شود." },
          { title: "لبه‌ها را بکشید", body: "لبه چپ کلیپ را تا جایی بکشید که باید شروع شود و لبه راست را تا جایی که باید تمام شود. برای بریدن در یک فریم دقیق، نشانگر پخش را آنجا ببرید و S را بزنید." },
          { title: "خروجی بگیرید", body: "MP4 یا WebM را انتخاب کنید، رزولوشن اصلی را نگه دارید و خروجی بگیرید. فقط بخشی که نگه داشته‌اید ذخیره می‌شود." },
        ],
        features: [
          { icon: "scissors", title: "کوتاه کردن از هر دو طرف", body: "شروع یا پایان کلیپ را بکشید. بخش برداشته‌شده گم نمی‌شود: لبه را دوباره بکشید تا برگردد." },
          { icon: "split", title: "جدا کردن در نشانگر پخش", body: "S را بزنید تا کلیپ در جای نشانگر پخش جدا شود، بعد تکه‌ای را که نمی‌خواهید حذف کنید." },
          { icon: "timer", title: "رفتن فریم به فریم", body: "یکی‌یکی فریم‌ها را جلو بروید تا لحظه دقیق بریدن را پیدا کنید؛ چسبیدن (snapping) را روشن یا خاموش کنید." },
          { icon: "file-down", title: "خروجی فقط یک بخش", body: "نقطه شروع و پایان بگذارید و فقط همان بخش را خروجی بگیرید، بی‌آنکه به باقی پروژه دست بزنید." },
          { icon: "shield", title: "بدون واترمارک، بدون حساب", body: "ویدیوی کوتاه‌شده شما پاک است. برای ویرایش یا خروجی گرفتن ثبت‌نام لازم نیست." },
        ],
        guide: [
          {
            title: "کوتاه کردن یا برداشتن بخشی از وسط",
            paragraphs: [
              "کوتاه کردن یعنی کم کردن کلیپ از ابتدا یا انتهای آن: لبه چپ را تا لحظه‌ای که ویدیو باید شروع شود و لبه راست را تا جایی که باید تمام شود بکشید. چیزی از فایل شما پاک نمی‌شود، پس اگر زیاد کشیدید، لبه را برگردانید و فریم‌ها برمی‌گردند.",
              "برای برداشتن بخشی از وسط، نشانگر پخش را به شروع بخش ناخواسته ببرید و S را بزنید، به پایان آن ببرید و دوباره S بزنید، سپس تکه وسط را انتخاب و حذف کنید. Ripple delete جای خالی را می‌بندد تا بخش بعدی فوراً شروع شود.",
            ],
          },
          {
            title: "برش دقیق",
            paragraphs: [
              "پیش از کوتاه کردن، تایم‌لاین را بزرگ کنید تا یک کشیدن کوچک فقط چند فریم جابه‌جا کند، و برای پیدا کردن لحظه دقیق فریم به فریم جلو بروید. اگر لبه مدام به کلیپ نزدیک یا نشانگر پخش می‌پرد، snapping را خاموش کنید.",
              "وقتی تایم‌لاین درست شد، با رزولوشن اصلی خروجی بگیرید تا کیفیت حفظ شود. اگر فقط یک بخش از پروژه بلند را لازم دارید، نقطه شروع و پایان بگذارید و فقط همان بخش را خروجی بگیرید. Ctrl+Z (در Mac کلید Cmd+Z) هر قدم را برمی‌گرداند، تا ۲۰۰ قدم.",
            ],
          },
        ],
        tips: [
          "پیش از کوتاه کردن، تایم‌لاین را بزرگ (زوم) کنید تا یک کشیدن کوچک فقط چند فریم را جابه‌جا کند.",
          "بعد از جدا کردن، «ripple delete» را به کار ببرید تا جای خالی بسته شود و بخش بعدی فوراً شروع شود.",
          "اشتباه کردید؟ Ctrl+Z (در Mac، Cmd+Z) را بزنید. AngCut تا 200 قدم برگشت را نگه می‌دارد.",
          "برای دیدن همه میان‌برهای کیبورد هنگام کار، ? را بزنید.",
        ],
        faqs: [
          { q: "آغاز و پایان ویدیو را چطور کوتاه کنم؟", a: "روی تایم‌لاین لبه چپ کلیپ را تا شروع تازه و لبه راست را تا پایان تازه بکشید، بعد خروجی بگیرید. می‌توانید نشانگر پخش را هم ببرید و برای جدا کردن در یک فریم دقیق S را بزنید." },
          { q: "آیا کوتاه کردن ویدیو کیفیت آن را کم می‌کند؟", a: "بخش نگه‌داشته‌شده هنگام خروجی دوباره انکود می‌شود. رزولوشن اصلی و «کیفیت بالا» را انتخاب کنید؛ نتیجه به چشم بیشتر مردم یکسان است." },
          { q: "آیا می‌توانم ویدیو را بدون واترمارک کوتاه کنم؟", a: "بله. AngCut هرگز واترمارک نمی‌گذارد، و نسخه پولی‌ای هم نیست که واترمارک را بردارد." },
          { q: "آیا برای کوتاه کردن ویدیوهای طولانی محدودیت اندازه هست؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. ویدیوهای طولانی یا 4K به حافظه کمپیوتر و فضای ذخیره مرورگر روی دستگاه شما بستگی دارند." },
          { q: "آیا هنگام کوتاه کردن، ویدیوی من آپلود می‌شود؟", a: "نه. کوتاه کردن و خروجی گرفتن در مرورگر شما انجام می‌شود. فایل شما روی دستگاه خودتان می‌ماند." },
          { q: "خروجی گرفتن از ویدیوی کوتاه‌شده چقدر وقت می‌گیرد؟", a: "به طول بخش نگه‌داشته‌شده، رزولوشن و کمپیوتر شما بستگی دارد. نوار پیشرفت نشان می‌دهد چقدر مانده، و می‌توانید لغوش کنید." },
          { q: "آیا با AngCut می‌توانم روی موبایل ویدیو را کوتاه کنم؟", a: "بله. در موبایل لبه‌های کلیپ را روی تایم‌لاین بکشید و با دو انگشت تایم‌لاین را بزرگ کنید تا دقیق‌تر ببُرید. برای کوتاه کردن تا فریم دقیق، ماوس یا تاچ‌پد هنوز آسان‌تر است." },
        ],
      },
    },
  },
  {
    slug: "cut-video",
    tool: "cut",
    icon: "split",
    updated: "2026-12-06",
    related: ["trim-video", "merge-videos", "video-speed-changer", "mute-video", "compress-video"],
    copy: {
      en: {
        navTitle: "Cut video",
        title: "Cut Video Online Free, No Watermark",
        description: "Cut a part out of the middle of a video for free. Split, delete and close the gap in your browser. No watermark, no upload, no account needed.",
        eyebrow: "Free video cutter",
        h1: "Cut out any part of a video, free",
        intro: "Remove a mistake, a pause or an unwanted part from the middle of your video. AngCut splits the clip, you delete the part you don't want, and the rest joins up.",
        cta: "Cut a video",
        steps: [
          { title: "Add your video", body: "Drag your MP4, MOV, WebM or MKV file into AngCut, or pick it from your computer. It goes on the timeline right away." },
          { title: "Split around the part", body: "Move the playhead to where the unwanted part starts and press S. Move it to where that part ends and press S again. Now that part is its own clip." },
          { title: "Delete and export", body: "Select the middle clip and use ripple delete so the gap closes. Play it back, then export as MP4 or WebM." },
        ],
        features: [
          { icon: "split", title: "Split at the playhead", body: "Press S or use the split button to cut a clip in two at the exact frame you are on." },
          { icon: "scissors", title: "Ripple delete", body: "Delete a part and the clips after it move left, so there is no black gap in your video." },
          { icon: "timer", title: "Frame-by-frame stepping", body: "Step one frame forward or back to find the exact point where a sentence ends." },
          { icon: "repeat", title: "Undo up to 200 steps", body: "Cut in the wrong place? Undo and try again. AngCut keeps up to 200 steps." },
          { icon: "shield", title: "Files stay on your device", body: "Your video is cut in the browser. Nothing is uploaded to a server." },
        ],
        tips: [
          "Zoom in on the timeline before you split, so a small move of the playhead is a fraction of a second, not several seconds.",
          "Snapping helps clips line up after a cut. Turn it off if it pulls the playhead or a clip to a place you don't want.",
          "Cut in a pause between words. A cut in the middle of a word sounds rough, even when the picture looks fine.",
          "To remove several parts, make all your splits first, then select the unwanted clips together and delete them in one go.",
        ],
        faqs: [
          { q: "How do I cut the middle out of a video?", a: "Split twice: once at the start of the part you want gone and once at its end. Select the clip between the two splits and use ripple delete. The two remaining parts join up without a gap." },
          { q: "What is the difference between cutting and trimming a video?", a: "Trimming removes footage from the start or end of a clip: you drag its edge. Cutting removes a part from anywhere, usually the middle: you split the clip and delete a piece. AngCut does both on the same timeline." },
          { q: "Is there a file size limit for videos I cut?", a: "AngCut sets no limit. Your video is read in the browser, so the practical limit is your computer's memory and the browser's storage. Long 4K files work best on a computer with plenty of memory." },
          { q: "Does cutting a video lower its quality?", a: "AngCut makes a new file when you export, so the video is encoded again. Pick the high quality setting and the same resolution as your source, and the difference is hard to see." },
          { q: "Will my cut video have a watermark?", a: "No. AngCut is free and adds no watermark or logo to your exported video. You don't need an account either." },
          { q: "Is my video uploaded when I cut it online?", a: "No. The file is read and processed in your browser and never leaves your device. AngCut keeps a copy in the browser's private storage so you can reopen the project. Deleting the project deletes that copy." },
          { q: "Can I cut a video on my phone?", a: "Yes. Move the playhead, split the clip and delete the part you don't need, all on a phone. Pinch the timeline to zoom in. For many precise cuts, a bigger screen is still easier." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو پرې کول",
        title: "ویډیو آنلاین وړیا پرې کړئ، بې واټرمارکه",
        description: "د ویډیو منځنۍ برخه وړیا پرې کړئ. کلیپ ووېشئ، اضافي برخه ړنګه کړئ او تشه پخپله تړل کېږي. بې واټرمارکه، بې اپلوډه او بې له حسابه.",
        eyebrow: "وړیا ویډیو پرې کوونکی",
        h1: "د ویډیو هره برخه وړیا پرې کړئ",
        intro: "تېروتنه، چوپتیا یا اضافي برخه د ویډیو له منځه لرې کړئ. AngCut کلیپ وېشي، تاسو ناغوښتې برخه ړنګه کړئ او پاتې برخې سره نښلي.",
        cta: "ویډیو پرې کړئ",
        steps: [
          { title: "ویډیو راوړئ", body: "خپل MP4، MOV، WebM یا MKV فایل AngCut ته راکش کړئ یا یې له کمپیوټره وټاکئ. فایل سمدستي په تایم‌لاین کې ځای نیسي." },
          { title: "د برخې دواړه سرونه ووېشئ", body: "پلې‌هېډ هغه ځای ته یوسئ چې ناغوښتې برخه پکې پیلېږي او S کېکاږئ. بیا یې د هغې برخې پای ته یوسئ او S بیا کېکاږئ. اوس هغه برخه یو جلا کلیپ دی." },
          { title: "ړنګ یې کړئ او ایکسپورټ کړئ", body: "منځنی کلیپ وټاکئ او د تشې تړلو سره (ripple delete) یې ړنګ کړئ. یو ځل یې وګورئ، بیا یې د MP4 یا WebM په بڼه ایکسپورټ کړئ." },
        ],
        features: [
          { icon: "split", title: "د پلې‌هېډ پر ځای وېشل", body: "S کېکاږئ یا د وېشلو تڼۍ وکاروئ، څو کلیپ په همغه چوکاټ کې په دوو برخو ووېشل شي." },
          { icon: "scissors", title: "ړنګول او د تشې تړل", body: "یوه برخه ړنګه کړئ، وروسته کلیپونه پخپله مخکې راځي او په ویډیو کې تور ځای نه پاتې کېږي." },
          { icon: "timer", title: "چوکاټ په چوکاټ تګ", body: "یو چوکاټ مخکې یا شاته لاړ شئ، څو هغه سم ځای ومومئ چې خبره پکې پای ته رسېږي." },
          { icon: "repeat", title: "تر 200 ګامونو بېرته ګرځېدل", body: "که مو په غلط ځای پرې کړه، بېرته یې وګرځوئ (Undo) او بیا هڅه وکړئ. AngCut تر 200 ګامونو ساتي." },
          { icon: "shield", title: "فایلونه ستاسو په وسیله کې پاتې کېږي", body: "ویډیو په براوزر کې پرې کېږي. هېڅ شی سرور ته نه اپلوډ کېږي." },
        ],
        tips: [
          "د وېشلو مخکې تایم‌لاین لوی (زوم) کړئ، څو د پلې‌هېډ لږ حرکت یوازې د ثانیې یوه برخه وي، نه څو ثانیې.",
          "سنېپ کول (snapping) کلیپونه یو له بل سره برابروي. که پلې‌هېډ یا کلیپ هغه ځای ته کشوي چې نه یې غواړئ، بند یې کړئ.",
          "د دوو خبرو ترمنځ په چوپتیا کې پرې کړئ. د کلمې په منځ کې پرې شوې خبره ناسمه اورېدل کېږي، که څه هم انځور سم ښکاري.",
          "که څو برخې لرې کوئ، لومړی ټول وېشل وکړئ، بیا ټولې ناغوښتې برخې یو ځای وټاکئ او په یو ځل یې ړنګې کړئ.",
        ],
        faqs: [
          { q: "د ویډیو منځنۍ برخه څنګه پرې کړم؟", a: "دوه ځله یې ووېشئ: یو ځل د ناغوښتې برخې په پیل کې او بل ځل د هغې په پای کې. د دواړو وېشونو ترمنځ کلیپ وټاکئ او د تشې تړلو سره یې ړنګ کړئ. پاتې دوه برخې پرته له تشې سره نښلي." },
          { q: "د ویډیو پرې کول او لنډول څه توپیر لري؟", a: "لنډول (trim) د کلیپ له پیل یا پای څخه برخه لرې کوي: د کلیپ څنډه کش کوئ. پرې کول له هر ځای، اکثره له منځه، برخه لرې کوي: کلیپ وېشئ او یوه ټوټه یې ړنګوئ. AngCut دواړه په یو تایم‌لاین کې کوي." },
          { q: "د هغو ویډیوګانو لپاره چې پرې یې کوم، د فایل د اندازې حد شته؟", a: "AngCut هېڅ حد نه لري. ویډیو په براوزر کې لوستل کېږي، نو اصلي حد ستاسو د کمپیوټر حافظه او د براوزر ځای دی. اوږدې 4K ویډیوګانې په هغه کمپیوټر ښې چلېږي چې ډېره حافظه لري." },
          { q: "ایا ویډیو پرې کول یې کیفیت کموي؟", a: "کله چې ایکسپورټ کوئ، AngCut نوی فایل جوړوي، نو ویډیو بیا انکوډ کېږي. د لوړ کیفیت تنظیم او د اصلي ویډیو په څېر ریزولوشن وټاکئ، توپیر به یې په سختۍ معلوم شي." },
          { q: "ایا پرې شوې ویډیو به واټرمارک ولري؟", a: "نه. AngCut وړیا دی او ستاسو په ایکسپورټ شوې ویډیو هېڅ واټرمارک یا لوګو نه لګوي. حساب جوړولو ته هم اړتیا نشته." },
          { q: "کله چې ویډیو آنلاین پرې کوم، ایا اپلوډ کېږي؟", a: "نه. فایل ستاسو په براوزر کې لوستل او پروسس کېږي او له وسیلې نه وځي. AngCut یې یوه کاپي د براوزر په خصوصي ځای کې ساتي، څو پروژه بیا پرانیستلی شئ. که پروژه ړنګه کړئ، کاپي هم ړنګېږي." },
          { q: "ایا په موبایل کې ویډیو پرې کولی شم؟", a: "هو. د پلې نښه وخوځوئ، کلیپ ووېشئ او اضافي برخه لرې کړئ، ټول په موبایل کې. د لوییدو لپاره ټایملاین په دوو ګوتو پراخ کړئ. د ډېرو دقیقو پرې کولو لپاره لویه پرده لا اسانه ده." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "برش ویدیو",
        title: "برش ویدیو آنلاین رایگان، بدون واترمارک",
        description: "بخشی از وسط ویدیو را رایگان ببرید. کلیپ را تقسیم کنید، بخش اضافی را پاک کنید و فاصله خودش بسته می‌شود. بدون واترمارک، بدون آپلود و بدون حساب.",
        eyebrow: "برش رایگان ویدیو",
        h1: "هر بخش ویدیو را رایگان ببرید",
        intro: "اشتباه، مکث یا بخش اضافی را از وسط ویدیو بردارید. AngCut کلیپ را تقسیم می‌کند، شما بخش ناخواسته را پاک می‌کنید و باقی ویدیو به هم وصل می‌شود.",
        cta: "ویدیو را ببرید",
        steps: [
          { title: "ویدیو را بیاورید", body: "فایل MP4، MOV، WebM یا MKV را به AngCut بکشید یا از کمپیوتر انتخاب کنید. فایل فوراً روی تایم‌لاین می‌آید." },
          { title: "دو سر بخش را تقسیم کنید", body: "نشانگر پخش را به جایی ببرید که بخش ناخواسته شروع می‌شود و S را بزنید. بعد آن را به پایان همان بخش ببرید و دوباره S را بزنید. حالا آن بخش یک کلیپ جدا است." },
          { title: "پاک کنید و خروجی بگیرید", body: "کلیپ وسط را انتخاب کنید و با حذف و بستن فاصله (ripple delete) پاکش کنید. یک بار ببینید، بعد به شکل MP4 یا WebM خروجی بگیرید." },
        ],
        features: [
          { icon: "split", title: "تقسیم در جای نشانگر پخش", body: "S را بزنید یا دکمه تقسیم را استفاده کنید تا کلیپ دقیقاً در همان فریم دو بخش شود." },
          { icon: "scissors", title: "پاک کردن و بستن فاصله", body: "یک بخش را پاک کنید، کلیپ‌های بعدی خودشان جلو می‌آیند و در ویدیو جای سیاه نمی‌ماند." },
          { icon: "timer", title: "رفتن فریم به فریم", body: "یک فریم جلو یا عقب بروید تا جای دقیقی را پیدا کنید که جمله در آن تمام می‌شود." },
          { icon: "repeat", title: "برگشت تا 200 قدم", body: "اگر در جای غلط بریدید، برگردانید (Undo) و دوباره امتحان کنید. AngCut تا 200 قدم را نگه می‌دارد." },
          { icon: "shield", title: "فایل‌ها روی دستگاه شما می‌مانند", body: "ویدیو در مرورگر بریده می‌شود. هیچ چیزی به سرور آپلود نمی‌شود." },
        ],
        tips: [
          "پیش از تقسیم، تایم‌لاین را بزرگ (زوم) کنید تا حرکت کوچک نشانگر پخش فقط کسری از ثانیه باشد، نه چند ثانیه.",
          "چسبیدن (snapping) کلیپ‌ها را با هم برابر می‌کند. اگر نشانگر یا کلیپ را به جایی می‌کشد که نمی‌خواهید، خاموشش کنید.",
          "در مکث میان دو جمله ببرید. بریدن در وسط یک کلمه در شنیدن ناجور است، حتی اگر تصویر درست معلوم شود.",
          "اگر چند بخش را برمی‌دارید، اول همه تقسیم‌ها را انجام دهید، بعد همه بخش‌های ناخواسته را با هم انتخاب کنید و یک‌جا پاک کنید.",
        ],
        faqs: [
          { q: "چطور بخش وسط ویدیو را ببرم؟", a: "دو بار تقسیم کنید: یک بار در شروع بخش ناخواسته و یک بار در پایان آن. کلیپ میان دو تقسیم را انتخاب کنید و با بستن فاصله پاکش کنید. دو بخش باقی‌مانده بدون فاصله به هم وصل می‌شوند." },
          { q: "فرق بریدن ویدیو با کوتاه کردن آن چیست؟", a: "کوتاه کردن (trim) از شروع یا پایان کلیپ برمی‌دارد: لبه کلیپ را می‌کشید. بریدن از هر جا، بیشتر از وسط، برمی‌دارد: کلیپ را تقسیم می‌کنید و یک تکه را پاک می‌کنید. AngCut هر دو را روی یک تایم‌لاین انجام می‌دهد." },
          { q: "برای ویدیویی که می‌برم محدودیت حجم فایل هست؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. ویدیو در مرورگر خوانده می‌شود، پس حد اصلی حافظه کمپیوتر و جای مرورگر است. ویدیوهای طولانی 4K روی کمپیوتری با حافظه زیاد بهتر کار می‌کنند." },
          { q: "آیا بریدن ویدیو کیفیتش را پایین می‌آورد؟", a: "AngCut هنگام خروجی فایل تازه می‌سازد، پس ویدیو دوباره انکود می‌شود. تنظیم کیفیت بالا و همان رزولوشن ویدیوی اصلی را انتخاب کنید تا فرقش به سختی دیده شود." },
          { q: "آیا ویدیوی بریده‌شده واترمارک دارد؟", a: "نه. AngCut رایگان است و روی ویدیوی شما هیچ واترمارک یا لوگو نمی‌گذارد. به ساختن حساب هم نیاز ندارید." },
          { q: "وقتی ویدیو را آنلاین می‌برم، آپلود می‌شود؟", a: "نه. فایل در مرورگر شما خوانده و پردازش می‌شود و از دستگاه بیرون نمی‌رود. AngCut یک کاپی را در جای خصوصی مرورگر نگه می‌دارد تا پروژه را دوباره باز کنید. با پاک کردن پروژه، آن کاپی هم پاک می‌شود." },
          { q: "آیا می‌توانم ویدیو را با موبایل ببرم؟", a: "بله. نشانگر پخش را جابه‌جا کنید، کلیپ را تقسیم کنید و بخش اضافه را حذف کنید، همه روی موبایل. با دو انگشت تایم‌لاین را بزرگ کنید. برای برش‌های زیاد و دقیق، صفحه بزرگ‌تر هنوز آسان‌تر است." },
        ],
      },
    },
  },
  {
    slug: "merge-videos",
    tool: "merge",
    icon: "combine",
    updated: "2026-12-05",
    related: ["cut-video", "add-music-to-video", "resize-video", "video-converter", "trim-video"],
    copy: {
      en: {
        navTitle: "Merge videos",
        title: "Merge Videos Online Free, No Watermark",
        description: "Merge videos online for free. Add several clips, put them in order, add a transition and export one MP4. No watermark, nothing uploaded.",
        eyebrow: "Free video merger",
        h1: "Merge videos into one, free",
        intro: "Join phone clips, screen recordings or parts of a longer video into a single file. Add your files, put them in order and export one video.",
        cta: "Merge videos",
        steps: [
          { title: "Add all your clips", body: "Select several files at once or drag them in. AngCut puts them on the timeline one after another, in the order you added them." },
          { title: "Set the order", body: "Drag clips on the timeline to change the order. Add a transition between two clips if you want a softer change." },
          { title: "Export one file", body: "Pick MP4 or WebM, a resolution and a quality, then export. You get one video with all your clips in it." },
        ],
        features: [
          { icon: "combine", title: "One after another", body: "Imported files line up on the timeline with no gaps, so a plain merge takes only a few clicks." },
          { icon: "layers", title: "46 transitions", body: "Cross dissolve, fade through black, wipe, push, zoom, whip pan, glitch and more, with a duration you set. Put one on every cut in one click." },
          { icon: "ratio", title: "Mixed sizes in one video", body: "Merge vertical and horizontal clips. Choose fit or fill for each clip and fill empty space with a colour or a blurred copy of the video." },
          { icon: "file-video", title: "MP4, MOV, WebM and MKV", body: "Merge files of different formats, as long as your browser can decode them, and export one MP4 or WebM." },
          { icon: "lock", title: "No upload", body: "Your clips are joined in the browser on your device. Nothing goes to a server." },
        ],
        tips: [
          "Pick the canvas size before you merge. If most clips are vertical, use 9:16. If most come from a camera, use 16:9.",
          "Use the blurred background for clips that don't match the canvas. It looks better than black bars.",
          "Clips filmed at different frame rates merge fine. Export at the frame rate most of your clips use, often 30.",
          "Keep transitions short, around half a second to 1 second, so the video doesn't drag.",
        ],
        faqs: [
          { q: "How many videos can I merge at once?", a: "AngCut sets no limit on the number of clips. Each file is read on your computer, so many clips or long 4K clips need more memory. If the browser slows down, export in parts and then merge those." },
          { q: "Can I merge videos of different sizes or orientations?", a: "Yes. Set one canvas size for the whole video, then choose fit or fill for each clip. Empty areas can be a colour or a blurred copy of the clip." },
          { q: "Can I merge an MOV and an MP4 into one video?", a: "Yes, if your browser can decode both files. Mixed formats go on the same timeline, and you export one MP4 or WebM." },
          { q: "Is there a watermark on merged videos?", a: "No. Merged videos export clean, with no watermark and no logo. It's free and you don't need an account." },
          { q: "Are my videos uploaded when I merge them?", a: "No. AngCut joins the clips in your browser, and the files stay on your device." },
          { q: "How long does it take to merge videos?", a: "It depends on the total length, the resolution you export and your computer. A progress bar shows how far along it is, and you can cancel at any time." },
          { q: "Can I add music to merged videos?", a: "Yes. Add an audio file on its own track under the clips, set the volume and fade it in and out." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیوګانې یو ځای کول",
        title: "ویډیوګانې آنلاین وړیا یو ځای کړئ، بې واټرمارکه",
        description: "ویډیوګانې آنلاین وړیا یو ځای کړئ. څو کلیپونه راوړئ، په ترتیب یې کېږدئ، لېږد ورزیات کړئ او یوه MP4 ایکسپورټ کړئ. بې واټرمارکه او بې اپلوډه.",
        eyebrow: "وړیا ویډیو یو ځای کوونکی",
        h1: "څو ویډیوګانې وړیا په یوه کې یو ځای کړئ",
        intro: "د موبایل کلیپونه، د سکرین ریکارډونه یا د یوې اوږدې ویډیو برخې په یوه فایل کې سره ونښلوئ. فایلونه راوړئ، ترتیب یې کړئ او یوه ویډیو ایکسپورټ کړئ.",
        cta: "ویډیوګانې یو ځای کړئ",
        steps: [
          { title: "ټول کلیپونه راوړئ", body: "څو فایلونه یو ځای وټاکئ یا یې راکش کړئ. AngCut یې په تایم‌لاین کې یو په بل پسې ږدي، په هماغه ترتیب چې راوړي مو دي." },
          { title: "ترتیب یې برابر کړئ", body: "د ترتیب بدلولو لپاره کلیپونه په تایم‌لاین کې کش کړئ. که نرم بدلون غواړئ، د دوو کلیپونو ترمنځ لېږد (transition) واچوئ." },
          { title: "یو فایل ایکسپورټ کړئ", body: "MP4 یا WebM، ریزولوشن او کیفیت وټاکئ، بیا ایکسپورټ کړئ. یوه ویډیو ترلاسه کوئ چې ټول کلیپونه پکې دي." },
        ],
        features: [
          { icon: "combine", title: "یو په بل پسې", body: "راوړل شوي فایلونه په تایم‌لاین کې پرته له تشې یو په بل پسې درېږي، نو ساده یو ځای کول په څو کلیکونو کېږي." },
          { icon: "layers", title: "46 ډوله لېږدونه", body: "ورو ګډېدل، له تور رنګ څخه تېرېدل، پاکېدل، ټېله، زوم، چټک څرخ او نور. موده یې پخپله ټاکلی شئ او په یوه کلیک یې په ټولو پرېکېدنو ږدئ." },
          { icon: "ratio", title: "ګډې اندازې په یوه ویډیو کې", body: "ولاړ او پراخه کلیپونه یو ځای کړئ. د هر کلیپ لپاره fit یا fill وټاکئ او تش ځای په یو رنګ یا د ویډیو په تت (blur) شوي انځور ډک کړئ." },
          { icon: "file-video", title: "MP4، MOV، WebM او MKV", body: "د بېلابېلو بڼو فایلونه یو ځای کړئ، تر هغه چې براوزر یې خلاصولی شي، او یوه MP4 یا WebM ایکسپورټ کړئ." },
          { icon: "lock", title: "اپلوډ نشته", body: "کلیپونه ستاسو په وسیله کې په براوزر کې سره نښلي. هېڅ شی سرور ته نه ځي." },
        ],
        tips: [
          "د یو ځای کولو مخکې د کینوس اندازه وټاکئ. که ډېری کلیپونه ولاړ وي، 9:16 وکاروئ. که له کمرې اخیستل شوي وي، 16:9 وکاروئ.",
          "د هغو کلیپونو لپاره چې له کینوس سره برابر نه دي، تت شوی شالید وکاروئ. له تورو پټیو ښه ښکاري.",
          "هغه کلیپونه چې په بېلابېل فرېم رېټ اخیستل شوي، ښه سره یو ځای کېږي. په هغه فرېم رېټ ایکسپورټ کړئ چې ډېری کلیپونه یې لري، اکثره 30.",
          "لېږدونه لنډ وساتئ، شاوخوا نیمه ثانیه تر 1 ثانیې، څو ویډیو ستړې کوونکې نه شي.",
        ],
        faqs: [
          { q: "په یو ځل څو ویډیوګانې یو ځای کولی شم؟", a: "AngCut د کلیپونو په شمېر هېڅ حد نه لګوي. هر فایل ستاسو په کمپیوټر کې لوستل کېږي، نو ډېرې یا اوږدې 4K ویډیوګانې ډېره حافظه غواړي. که براوزر ورو شو، ویډیو په برخو ایکسپورټ کړئ او بیا هغه برخې یو ځای کړئ." },
          { q: "ایا د بېلابېلو اندازو یا لوریو ویډیوګانې یو ځای کولی شم؟", a: "هو. د ټولې ویډیو لپاره د کینوس یوه اندازه وټاکئ، بیا د هر کلیپ لپاره fit یا fill وټاکئ. تش ځایونه په رنګ یا د کلیپ په تت شوي انځور ډکېږي." },
          { q: "ایا MOV او MP4 ویډیوګانې په یوه کې یو ځای کولی شم؟", a: "هو، که ستاسو براوزر دواړه فایلونه خلاصولی شي. بېلابېلې بڼې په یو تایم‌لاین کې ځای نیسي او تاسو یوه MP4 یا WebM ایکسپورټ کوئ." },
          { q: "ایا یو ځای شوې ویډیو واټرمارک لري؟", a: "نه. یو ځای شوې ویډیوګانې پاکې ایکسپورټ کېږي، بې واټرمارک او بې لوګو. وړیا دی او حساب ته اړتیا نشته." },
          { q: "کله چې ویډیوګانې یو ځای کوم، ایا اپلوډ کېږي؟", a: "نه. AngCut کلیپونه ستاسو په براوزر کې سره نښلوي او فایلونه ستاسو په وسیله کې پاتې کېږي." },
          { q: "د ویډیوګانو یو ځای کول څومره وخت نیسي؟", a: "دا د ټولې ویډیو په اوږدوالي، د ایکسپورټ په ریزولوشن او ستاسو په کمپیوټر پورې اړه لري. د پرمختګ پټۍ ښيي چې کار چېرې رسېدلی، او هر وخت یې لغوه کولی شئ." },
          { q: "ایا یو ځای شوو ویډیوګانو ته موسیقي ورزیاتولی شم؟", a: "هو. د کلیپونو لاندې په جلا ټریک کې یو غږیز فایل واچوئ، غږ یې برابر کړئ او پیل او پای یې ورو (fade) کړئ." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "یکجا کردن ویدیوها",
        title: "یکجا کردن ویدیوها آنلاین رایگان، بدون واترمارک",
        description: "ویدیوها را آنلاین و رایگان یکجا کنید. چند کلیپ بیاورید، ترتیبشان را درست کنید، انتقال بگذارید و یک MP4 خروجی بگیرید. بدون واترمارک و بدون آپلود.",
        eyebrow: "یکجا کردن رایگان ویدیو",
        h1: "چند ویدیو را رایگان در یک ویدیو یکجا کنید",
        intro: "کلیپ‌های موبایل، ضبط صفحه یا بخش‌های یک ویدیوی طولانی را در یک فایل به هم وصل کنید. فایل‌ها را بیاورید، مرتب کنید و یک ویدیو خروجی بگیرید.",
        cta: "ویدیوها را یکجا کنید",
        steps: [
          { title: "همه کلیپ‌ها را بیاورید", body: "چند فایل را با هم انتخاب کنید یا بکشید. AngCut آن‌ها را روی تایم‌لاین پشت سر هم می‌گذارد، به همان ترتیبی که آورده‌اید." },
          { title: "ترتیب را درست کنید", body: "برای تغییر ترتیب، کلیپ‌ها را روی تایم‌لاین بکشید. اگر تغییر نرم‌تر می‌خواهید، میان دو کلیپ انتقال (transition) بگذارید." },
          { title: "یک فایل خروجی بگیرید", body: "MP4 یا WebM، رزولوشن و کیفیت را انتخاب کنید و خروجی بگیرید. یک ویدیو می‌گیرید که همه کلیپ‌ها در آن است." },
        ],
        features: [
          { icon: "combine", title: "پشت سر هم", body: "فایل‌های آورده‌شده بدون فاصله روی تایم‌لاین پشت سر هم قرار می‌گیرند، پس یکجا کردن ساده با چند کلیک تمام می‌شود." },
          { icon: "layers", title: "46 انتقال", body: "محو شدن در هم، گذر از سیاه، پاک شدن، هل دادن، زوم، چرخش تند و بیشتر، با مدتی که خودتان تعیین می‌کنید. با یک کلیک روی همه برش‌ها بگذارید." },
          { icon: "ratio", title: "اندازه‌های مختلف در یک ویدیو", body: "کلیپ‌های ایستاده و افقی را یکجا کنید. برای هر کلیپ fit یا fill را انتخاب کنید و جای خالی را با یک رنگ یا کاپی تار ویدیو پر کنید." },
          { icon: "file-video", title: "MP4، MOV، WebM و MKV", body: "فایل‌هایی با فارمت‌های مختلف را یکجا کنید، تا وقتی مرورگر بتواند بازشان کند، و یک MP4 یا WebM خروجی بگیرید." },
          { icon: "lock", title: "بدون آپلود", body: "کلیپ‌ها در مرورگر و روی دستگاه خودتان به هم وصل می‌شوند. هیچ چیزی به سرور نمی‌رود." },
        ],
        tips: [
          "پیش از یکجا کردن، اندازه بوم (canvas) را انتخاب کنید. اگر بیشتر کلیپ‌ها ایستاده‌اند 9:16، و اگر از کمره‌اند 16:9 را بگیرید.",
          "برای کلیپ‌هایی که با بوم جور نیستند پس‌زمینه تار را استفاده کنید. از نوارهای سیاه بهتر معلوم می‌شود.",
          "کلیپ‌هایی که با فریم‌ریت مختلف ثبت شده‌اند، خوب یکجا می‌شوند. با فریم‌ریتی خروجی بگیرید که بیشتر کلیپ‌ها دارند، معمولاً 30.",
          "انتقال‌ها را کوتاه نگه دارید، حدود نیم ثانیه تا 1 ثانیه، تا ویدیو کش پیدا نکند.",
        ],
        faqs: [
          { q: "چند ویدیو را می‌توانم یکباره یکجا کنم؟", a: "AngCut برای تعداد کلیپ‌ها محدودیتی نمی‌گذارد. هر فایل روی کمپیوتر شما خوانده می‌شود، پس کلیپ‌های زیاد یا طولانی 4K حافظه بیشتری می‌خواهند. اگر مرورگر کند شد، ویدیو را بخش بخش خروجی بگیرید و بعد آن بخش‌ها را یکجا کنید." },
          { q: "آیا ویدیوهایی با اندازه یا جهت مختلف را می‌توانم یکجا کنم؟", a: "بله. برای کل ویدیو یک اندازه بوم تعیین کنید، بعد برای هر کلیپ fit یا fill را انتخاب کنید. جاهای خالی با رنگ یا کاپی تار کلیپ پر می‌شود." },
          { q: "آیا می‌توانم MOV و MP4 را در یک ویدیو یکجا کنم؟", a: "بله، اگر مرورگر شما هر دو فایل را باز کرده بتواند. فارمت‌های مختلف روی یک تایم‌لاین می‌آیند و شما یک MP4 یا WebM خروجی می‌گیرید." },
          { q: "آیا ویدیوی یکجا‌شده واترمارک دارد؟", a: "نه. ویدیوهای یکجا‌شده پاک خروجی می‌شوند، بدون واترمارک و بدون لوگو. رایگان است و به حساب نیاز ندارید." },
          { q: "وقتی ویدیوها را یکجا می‌کنم، آپلود می‌شوند؟", a: "نه. AngCut کلیپ‌ها را در مرورگر شما به هم وصل می‌کند و فایل‌ها روی دستگاهتان می‌مانند." },
          { q: "یکجا کردن ویدیوها چقدر وقت می‌گیرد؟", a: "به طول کل ویدیو، رزولوشن خروجی و کمپیوتر شما بستگی دارد. نوار پیشرفت نشان می‌دهد کار تا کجا رسیده و هر وقت بخواهید می‌توانید لغوش کنید." },
          { q: "آیا می‌توانم به ویدیوهای یکجا‌شده موسیقی بیفزایم؟", a: "بله. یک فایل صوتی را روی ترک جداگانه زیر کلیپ‌ها بگذارید، صدایش را تنظیم کنید و شروع و پایانش را آرام (fade) کنید." },
        ],
      },
    },
  },
  {
    slug: "crop-video",
    tool: "crop",
    icon: "crop",
    updated: "2026-12-05",
    related: ["resize-video", "rotate-video", "video-to-gif", "cut-video", "compress-video"],
    copy: {
      en: {
        navTitle: "Crop video",
        title: "Crop Video Online Free, No Watermark",
        description: "Crop a video online for free. Drag the handles to cut away edges, black bars or anything you don't want in frame. No watermark, no upload.",
        eyebrow: "Free video cropper",
        h1: "Crop video online, free",
        intro: "Cut away the edges of your video: black bars, a messy background or a person at the side of the frame. Drag the crop handles and see the result right away.",
        cta: "Crop a video",
        steps: [
          { title: "Add your video", body: "Drag your file into AngCut. The crop tool opens with the clip selected." },
          { title: "Drag the crop handles", body: "Pull the handles on the preview to keep only the part you want. Then choose fit or fill to place the cropped clip on the canvas." },
          { title: "Export", body: "Pick MP4 or WebM and a resolution, and export your cropped video." },
        ],
        features: [
          { icon: "crop", title: "Crop with handles", body: "Drag the edges of the crop box on the preview and see the result as you go." },
          { icon: "ratio", title: "Canvas sizes for every platform", body: "After cropping, set the canvas to 9:16, 1:1, 4:5 or 16:9 so the video fits where you post it." },
          { icon: "sliders", title: "Fit, fill or stretch", body: "Choose how the cropped clip sits on the canvas: show all of it, fill the frame, or stretch it to the edges." },
          { icon: "monitor", title: "Export up to 4K", body: "Export at 480p, 720p, 1080p, 1440p or 4K, at 24 to 60 frames per second." },
          { icon: "shield", title: "Private by design", body: "The video is cropped in your browser and never uploaded." },
        ],
        tips: [
          "Cropping removes pixels. If you crop a 1080p video to half its width, exporting at 4K won't add the detail back.",
          "To turn a horizontal video into a vertical one, set the canvas to 9:16 first, then crop to the part you want and choose fill.",
          "Remove black bars by cropping them off, then choose fill so the picture covers the whole canvas.",
          "Leave a little space around faces and text. Platforms put buttons and captions near the edges of vertical videos.",
        ],
        faqs: [
          { q: "What is the difference between cropping a video and resizing it?", a: "Cropping cuts away part of the picture. Resizing changes the canvas, for example from 16:9 to 9:16, without removing anything; empty space gets a colour or a blur. You often use both together." },
          { q: "Can I crop a video to 9:16 for TikTok or Reels?", a: "Yes. Set the canvas to 9:16, then crop the clip to the area you want and choose fill so it covers the frame." },
          { q: "Does cropping a video make it blurry?", a: "Cropping keeps fewer pixels, so a heavy crop that is scaled up can look softer. A light crop of a 1080p or 4K video usually stays sharp. Export with the high quality setting." },
          { q: "Can I crop black bars out of a video?", a: "Yes. Drag the crop handles in to the edge of the picture, then choose fill so the video covers the canvas." },
          { q: "Is the crop video tool really free with no watermark?", a: "Yes. Cropping and exporting are free, with no watermark, no export limit and no account." },
          { q: "Is there a size limit for videos I crop?", a: "AngCut sets none. The file is opened in your browser, so your computer's memory and the browser's storage are the practical limit." },
          { q: "Is my video uploaded when I crop it?", a: "No. Cropping happens in your browser, and the file stays on your device." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو کراپ کول",
        title: "ویډیو آنلاین وړیا کراپ کړئ، بې واټرمارکه",
        description: "ویډیو آنلاین وړیا کراپ کړئ. د کراپ څنډې کش کړئ او اضافي غاړې، تورې پټۍ یا ناغوښتي شیان لرې کړئ. بې واټرمارکه او بې اپلوډه.",
        eyebrow: "وړیا ویډیو کراپ",
        h1: "ویډیو آنلاین وړیا کراپ کړئ",
        intro: "د ویډیو غاړې لرې کړئ: تورې پټۍ، ګډوډ شالید یا هغه څوک چې د چوکاټ په څنډه کې دی. د کراپ څنډې کش کړئ او پایله سمدستي وګورئ.",
        cta: "ویډیو کراپ کړئ",
        steps: [
          { title: "ویډیو راوړئ", body: "خپل فایل AngCut ته راکش کړئ. د کراپ وسیله د ټاکل شوي کلیپ سره خلاصېږي." },
          { title: "د کراپ څنډې کش کړئ", body: "په مخکتنه کې څنډې کش کړئ، څو یوازې هغه برخه پاتې شي چې غواړئ یې. بیا fit یا fill وټاکئ، څو کراپ شوی کلیپ په کینوس کې ځای ونیسي." },
          { title: "ایکسپورټ کړئ", body: "MP4 یا WebM او ریزولوشن وټاکئ او کراپ شوې ویډیو ایکسپورټ کړئ." },
        ],
        features: [
          { icon: "crop", title: "د څنډو په کش کولو کراپ", body: "په مخکتنه کې د کراپ چوکاټ څنډې کش کړئ او پایله همدا مهال وګورئ." },
          { icon: "ratio", title: "د هر پلیټفارم لپاره د کینوس اندازې", body: "د کراپ وروسته کینوس 9:16، 1:1، 4:5 یا 16:9 ته واړوئ، څو ویډیو هغه ځای ته برابره شي چې پکې یې خپروئ." },
          { icon: "sliders", title: "Fit، fill یا stretch", body: "وټاکئ چې کراپ شوی کلیپ په کینوس کې څنګه ښکاره شي: ټول ښکاره شي، ټول چوکاټ ډک کړي، یا تر څنډو پورې وغځول شي." },
          { icon: "monitor", title: "تر 4K پورې ایکسپورټ", body: "په 480p، 720p، 1080p، 1440p یا 4K او په ثانیه کې له 24 تر 60 چوکاټونو ایکسپورټ کړئ." },
          { icon: "shield", title: "خصوصي پاتې کېږي", body: "ویډیو ستاسو په براوزر کې کراپ کېږي او هېڅکله نه اپلوډ کېږي." },
        ],
        tips: [
          "کراپ پکسلونه لرې کوي. که د 1080p ویډیو نیم پلنوالی کراپ کړئ، په 4K ایکسپورټ به یې جزئیات بېرته رانه شي.",
          "د پراخې ویډیو د ولاړې جوړولو لپاره لومړی کینوس 9:16 کړئ، بیا هغه برخه کراپ کړئ چې غواړئ یې او fill وټاکئ.",
          "تورې پټۍ په کراپ لرې کړئ، بیا fill وټاکئ، څو انځور ټول کینوس ونیسي.",
          "د مخونو او لیکنو شاوخوا لږ ځای پرېږدئ. پلیټفارمونه د ولاړو ویډیوګانو په څنډو کې تڼۍ او لیکنې ږدي.",
        ],
        faqs: [
          { q: "د ویډیو کراپ کول او د اندازې بدلول څه توپیر لري؟", a: "کراپ د انځور یوه برخه لرې کوي. د اندازې بدلول کینوس بدلوي، لکه له 16:9 نه 9:16 ته، پرته له دې چې څه لرې شي؛ تش ځای په رنګ یا تت انځور ډکېږي. اکثره دواړه یو ځای کارول کېږي." },
          { q: "ایا ویډیو د TikTok یا Reels لپاره 9:16 ته کراپ کولی شم؟", a: "هو. کینوس 9:16 کړئ، بیا کلیپ هغې برخې ته کراپ کړئ چې غواړئ یې او fill وټاکئ، څو ټول چوکاټ ونیسي." },
          { q: "ایا ویډیو کراپ کول یې تته کوي؟", a: "کراپ لږ پکسلونه ساتي، نو که ډېره برخه کراپ او بیا لویه شي، لږ نرمه ښکارېدای شي. د 1080p یا 4K ویډیو لږ کراپ عموماً روښانه ښکاري. د لوړ کیفیت تنظیم سره ایکسپورټ کړئ." },
          { q: "ایا د ویډیو تورې پټۍ په کراپ لرې کولی شم؟", a: "هو. د کراپ څنډې د انځور تر څنډې پورې دننه راکش کړئ، بیا fill وټاکئ، څو ویډیو ټول کینوس ونیسي." },
          { q: "ایا د ویډیو کراپ وسیله رښتیا وړیا او بې واټرمارکه ده؟", a: "هو. کراپ او ایکسپورټ دواړه وړیا دي، بې واټرمارکه، بې د ایکسپورټ له حده او بې له حسابه." },
          { q: "د هغو ویډیوګانو لپاره چې کراپ یې کوم، د اندازې حد شته؟", a: "AngCut هېڅ حد نه ټاکي. فایل ستاسو په براوزر کې خلاصېږي، نو ستاسو د کمپیوټر حافظه او د براوزر ځای یې اصلي حد دی." },
          { q: "کله چې ویډیو کراپ کوم، ایا اپلوډ کېږي؟", a: "نه. کراپ ستاسو په براوزر کې کېږي او فایل ستاسو په وسیله کې پاتې کېږي." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "کراپ ویدیو",
        title: "کراپ ویدیو آنلاین رایگان، بدون واترمارک",
        description: "ویدیو را آنلاین و رایگان کراپ کنید. لبه‌های کراپ را بکشید و کناره‌ها، نوارهای سیاه یا چیزهای ناخواسته را بردارید. بدون واترمارک و بدون آپلود.",
        eyebrow: "کراپ رایگان ویدیو",
        h1: "ویدیو را آنلاین و رایگان کراپ کنید",
        intro: "کناره‌های ویدیو را بردارید: نوارهای سیاه، پس‌زمینه شلوغ یا کسی که در لبه تصویر است. لبه‌های کراپ را بکشید و نتیجه را فوراً ببینید.",
        cta: "ویدیو را کراپ کنید",
        steps: [
          { title: "ویدیو را بیاورید", body: "فایل خود را به AngCut بکشید. ابزار کراپ با کلیپ انتخاب‌شده باز می‌شود." },
          { title: "لبه‌های کراپ را بکشید", body: "لبه‌ها را روی پیش‌نمایش بکشید تا فقط بخشی که می‌خواهید بماند. بعد fit یا fill را انتخاب کنید تا کلیپ کراپ‌شده در بوم جا شود." },
          { title: "خروجی بگیرید", body: "MP4 یا WebM و رزولوشن را انتخاب کنید و از ویدیوی کراپ‌شده خروجی بگیرید." },
        ],
        features: [
          { icon: "crop", title: "کراپ با کشیدن لبه‌ها", body: "لبه‌های قاب کراپ را روی پیش‌نمایش بکشید و نتیجه را همان لحظه ببینید." },
          { icon: "ratio", title: "اندازه بوم برای هر پلتفرم", body: "بعد از کراپ، بوم را به 9:16، 1:1، 4:5 یا 16:9 تغییر دهید تا ویدیو با جایی که نشر می‌کنید جور شود." },
          { icon: "sliders", title: "Fit، fill یا stretch", body: "انتخاب کنید کلیپ کراپ‌شده در بوم چطور بنشیند: همه‌اش دیده شود، کل قاب را پر کند، یا تا لبه‌ها کش شود." },
          { icon: "monitor", title: "خروجی تا 4K", body: "با 480p، 720p، 1080p، 1440p یا 4K و از 24 تا 60 فریم در ثانیه خروجی بگیرید." },
          { icon: "shield", title: "خصوصی می‌ماند", body: "ویدیو در مرورگر شما کراپ می‌شود و هرگز آپلود نمی‌شود." },
        ],
        tips: [
          "کراپ پیکسل‌ها را برمی‌دارد. اگر نیم پهنای یک ویدیوی 1080p را کراپ کنید، خروجی 4K جزئیات را برنمی‌گرداند.",
          "برای ساختن ویدیوی ایستاده از ویدیوی افقی، اول بوم را 9:16 کنید، بعد بخشی را که می‌خواهید کراپ کنید و fill را انتخاب کنید.",
          "نوارهای سیاه را با کراپ بردارید، بعد fill را انتخاب کنید تا تصویر کل بوم را بگیرد.",
          "دور چهره‌ها و نوشته‌ها کمی جای خالی بگذارید. پلتفرم‌ها در لبه‌های ویدیوی ایستاده دکمه و نوشته می‌گذارند.",
        ],
        faqs: [
          { q: "فرق کراپ کردن ویدیو با تغییر اندازه آن چیست؟", a: "کراپ بخشی از تصویر را برمی‌دارد. تغییر اندازه بوم را عوض می‌کند، مثلاً از 16:9 به 9:16، بدون این‌که چیزی برداشته شود؛ جای خالی با رنگ یا تصویر تار پر می‌شود. معمولاً هر دو را با هم استفاده می‌کنید." },
          { q: "آیا می‌توانم ویدیو را برای TikTok یا Reels به 9:16 کراپ کنم؟", a: "بله. بوم را 9:16 کنید، بعد کلیپ را به بخشی که می‌خواهید کراپ کنید و fill را انتخاب کنید تا کل قاب را بپوشاند." },
          { q: "آیا کراپ کردن ویدیو آن را تار می‌کند؟", a: "کراپ پیکسل کمتری نگه می‌دارد، پس کراپ زیاد که بعد بزرگ شود کمی نرم‌تر معلوم می‌شود. کراپ کم از ویدیوی 1080p یا 4K معمولاً واضح می‌ماند. با تنظیم کیفیت بالا خروجی بگیرید." },
          { q: "آیا می‌توانم نوارهای سیاه ویدیو را با کراپ بردارم؟", a: "بله. لبه‌های کراپ را تا لبه تصویر به داخل بکشید، بعد fill را انتخاب کنید تا ویدیو کل بوم را بپوشاند." },
          { q: "آیا ابزار کراپ ویدیو واقعاً رایگان و بدون واترمارک است؟", a: "بله. کراپ و خروجی هر دو رایگان‌اند، بدون واترمارک، بدون محدودیت خروجی و بدون حساب." },
          { q: "برای ویدیویی که کراپ می‌کنم محدودیت حجم هست؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. فایل در مرورگر شما باز می‌شود، پس حافظه کمپیوتر و جای مرورگر حد اصلی است." },
          { q: "وقتی ویدیو را کراپ می‌کنم، آپلود می‌شود؟", a: "نه. کراپ در مرورگر شما انجام می‌شود و فایل روی دستگاهتان می‌ماند." },
        ],
      },
    },
  },
  {
    slug: "resize-video",
    tool: "resize",
    icon: "ratio",
    updated: "2026-12-06",
    related: ["crop-video", "rotate-video", "compress-video", "video-converter", "add-text-to-video"],
    copy: {
      en: {
        navTitle: "Resize video",
        title: "Resize Video for Instagram and TikTok, Free",
        description: "Resize video for Instagram, TikTok, YouTube and Shorts in your browser. Pick 9:16, 1:1, 4:5 or 16:9, fill the gaps with blur. Free, no watermark.",
        eyebrow: "Free video resizer",
        h1: "Resize video for Instagram, TikTok and YouTube",
        intro: "Pick the shape your platform wants and AngCut fits your video into it. Fill empty space with a colour or a blurred copy of the video, then export.",
        cta: "Resize a video",
        steps: [
          { title: "Add your video", body: "Drag the file into AngCut or pick it from your computer. MP4, MOV, WebM and MKV work when your browser can play them." },
          { title: "Pick a size", body: "Choose a canvas preset: 9:16 for TikTok, Reels and Shorts, 1:1 or 4:5 for the Instagram feed, 16:9 for YouTube. Then choose fit, fill or stretch." },
          { title: "Export", body: "Pick 720p or 1080p and export as MP4. The file is saved to your device, with no watermark." },
        ],
        features: [
          { icon: "ratio", title: "Presets for each platform", body: "16:9, 9:16, 1:1, 4:5, 4:3, 3:4, 2:3 for Pinterest, 21:9 and 1.91:1 for Facebook and LinkedIn. Or type your own width and height." },
          { icon: "layers", title: "Blurred background", body: "Turning a wide video into 9:16 leaves empty bars. Fill them with a blurred copy of the video or a plain colour." },
          { icon: "sliders", title: "Fit, fill or stretch", body: "Fit shows the whole frame, fill covers the canvas and cuts the edges, stretch fills it without cutting. Move and scale the clip by hand if you like." },
          { icon: "monitor", title: "480p to 4K", body: "Set the export resolution from 480p up to 4K and the frame rate from 24 to 60." },
          { icon: "shield", title: "Stays on your device", body: "Your video is read and resized in the browser. Nothing is uploaded." },
        ],
        tips: [
          "For TikTok, Reels and Shorts, use 9:16 at 1080p (1080 x 1920). It looks sharp and the file stays a sensible size.",
          "For the Instagram feed, 4:5 takes more screen space than 1:1, so more people stop on it.",
          "If faces get cut off with fill, switch to fit and use the blurred background instead.",
          "Keep text and logos away from the bottom 15% of a 9:16 video. Apps put buttons and captions there.",
        ],
        faqs: [
          { q: "What size should I resize a video to for TikTok?", a: "Use the 9:16 preset at 1080p, which gives 1080 x 1920 pixels. The same size works for Instagram Reels and YouTube Shorts." },
          { q: "Which aspect ratio is best when resizing a video for the Instagram feed?", a: "4:5 (1080 x 1350) fills the most space in the feed. 1:1 also works if you want a square look." },
          { q: "Does resizing a video cut off part of the picture?", a: "Only if you choose fill. Fit keeps the whole frame and fills the empty space with a colour or a blurred copy of the video. You can also drag and scale the clip on the preview to choose what stays in view." },
          { q: "Will resizing my video lower its quality?", a: "Exporting always re-encodes the video, but at the high quality setting and the same resolution the change is hard to see. Scaling a 720p video up to 4K won't add detail." },
          { q: "Is there a file size limit for resizing videos in AngCut?", a: "AngCut sets no limit. Your device's memory and the browser's storage are the practical limit, so very long 4K files may be slow on older computers." },
          { q: "Can I resize a video on my phone?", a: "Yes. The editor works on phones and tablets. Pick a platform or aspect ratio in the canvas settings and export." },
          { q: "Does the resized video have a watermark?", a: "No. AngCut is free, adds no watermark and needs no account." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "د ویډیو اندازه بدلول",
        title: "د ویډیو اندازه بدلول د Instagram او TikTok لپاره",
        description: "د Instagram، TikTok، YouTube او Shorts لپاره د ویډیو اندازه په براوزر کې بدله کړئ. 9:16، 1:1، 4:5 یا 16:9 وټاکئ. وړیا، پرته له واټرمارک.",
        eyebrow: "وړیا د ویډیو اندازه بدلوونکی",
        h1: "د Instagram، TikTok او YouTube لپاره د ویډیو اندازه بدله کړئ",
        intro: "هغه بڼه وټاکئ چې ستاسو پلیټفارم یې غواړي، AngCut به ویډیو پکې ځای کړي. خالي ځای په یو رنګ یا د ویډیو په تت کاپي ډک کړئ او بیا یې ایکسپورټ کړئ.",
        cta: "د ویډیو اندازه بدله کړئ",
        steps: [
          { title: "ویډیو راوړئ", body: "فایل AngCut ته کش کړئ یا یې له کمپیوټر څخه وټاکئ. MP4، MOV، WebM او MKV کار کوي که ستاسو براوزر یې چلولی شي." },
          { title: "اندازه وټاکئ", body: "د کینوس یوه اندازه وټاکئ: TikTok، Reels او Shorts لپاره 9:16، د Instagram فیډ لپاره 1:1 یا 4:5، او YouTube لپاره 16:9. بیا fit، fill یا stretch وټاکئ." },
          { title: "ایکسپورټ کړئ", body: "720p یا 1080p وټاکئ او ویډیو د MP4 په بڼه ایکسپورټ کړئ. فایل ستاسو په وسیله کې پرته له واټرمارک ساتل کېږي." },
        ],
        features: [
          { icon: "ratio", title: "د هر پلیټفارم لپاره اندازې", body: "16:9، 9:16، 1:1، 4:5، 4:3، 3:4، د Pinterest لپاره 2:3، 21:9 او د Facebook او LinkedIn لپاره 1.91:1. یا خپل پلنوالی او لوړوالی پخپله ولیکئ." },
          { icon: "layers", title: "تت شالید", body: "کله چې پلنه ویډیو 9:16 ته اړوئ، خالي پټۍ پاتې کېږي. هغه د ویډیو په تت کاپي یا یو ساده رنګ ډکې کړئ." },
          { icon: "sliders", title: "Fit، fill یا stretch", body: "Fit ټوله صحنه ښيي، fill ټول کینوس پوښي او غاړې یې پرې کوي، stretch یې پرته له پرې کولو غځوي. کلیپ په لاس هم ځای پر ځای او لوی یا کوچنی کولی شئ." },
          { icon: "monitor", title: "له 480p تر 4K", body: "د ایکسپورټ کیفیت له 480p تر 4K او د فریم شمېر له 24 تر 60 پورې وټاکئ." },
          { icon: "shield", title: "ستاسو په وسیله کې پاتې کېږي", body: "ویډیو مو په براوزر کې لوستل کېږي او اندازه یې بدلېږي. هېڅ شی اپلوډ نه کېږي." },
        ],
        tips: [
          "TikTok، Reels او Shorts لپاره 9:16 په 1080p (1080 x 1920) وکاروئ. ویډیو روښانه ښکاري او فایل هم ډېر دروند نه شي.",
          "د Instagram په فیډ کې 4:5 تر 1:1 ډېر ځای نیسي، نو ډېر خلک پرې تم کېږي.",
          "که په fill کې د خلکو مخونه پرې کېږي، fit ته واوړئ او تت شالید وکاروئ.",
          "د 9:16 ویډیو په ښکته 15% برخه کې متن او لوګو مه ږدئ. اپلیکېشنونه هلته تڼۍ او لیکنې ښيي.",
        ],
        faqs: [
          { q: "د TikTok لپاره د ویډیو اندازه څو ته بدله کړم؟", a: "9:16 په 1080p وټاکئ چې 1080 x 1920 پیکسله کېږي. همدا اندازه د Instagram Reels او YouTube Shorts لپاره هم سمه ده." },
          { q: "د Instagram فیډ لپاره د ویډیو اندازه بدلولو کې کومه نسبت غوره ده؟", a: "4:5 (1080 x 1350) په فیډ کې تر ټولو ډېر ځای نیسي. که مربع بڼه خوښوئ، 1:1 هم ښه ده." },
          { q: "ایا د ویډیو اندازه بدلول د انځور یوه برخه پرې کوي؟", a: "یوازې هغه وخت چې fill وټاکئ. Fit ټوله صحنه ساتي او خالي ځای په رنګ یا د ویډیو په تت کاپي ډکوي. کلیپ په مخکتنه کې کش او لوی یا کوچنی کولی شئ، څو وټاکئ چې کومه برخه ښکاره شي." },
          { q: "ایا د ویډیو اندازه بدلول کیفیت کموي؟", a: "ایکسپورټ تل ویډیو بیا کوډ کوي، خو په لوړ کیفیت او هماغه ریزولوشن کې توپیر په سختۍ لیدل کېږي. 720p ویډیو 4K ته لویول نور جزئیات نه ورزیاتوي." },
          { q: "په AngCut کې د اندازې بدلولو لپاره د فایل حجم حد لري؟", a: "AngCut هېڅ حد نه ټاکي. د وسیلې حافظه او د براوزر ځای اصلي حد دی، نو ډېرې اوږدې 4K ویډیوګانې په زړو کمپیوټرونو کې ورو کار کوي." },
          { q: "ایا د ویډیو اندازه په موبایل کې بدلولی شم؟", a: "هو. اېډیټر په موبایل او ټابلېټ کار کوي. د کینوس په ترتیباتو کې پلېټفارم یا اړخ تناسب وټاکئ او اېکسپورټ کړئ." },
          { q: "ایا د اندازه بدلې شوې ویډیو واټرمارک لري؟", a: "نه. AngCut وړیا دی، واټرمارک نه اچوي او حساب ته اړتیا نه لري." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "تغییر اندازه ویدیو",
        title: "تغییر اندازه ویدیو برای Instagram و TikTok",
        description: "اندازه ویدیو را برای Instagram، TikTok، YouTube و Shorts در مرورگر عوض کنید. 9:16، 1:1، 4:5 یا 16:9 را انتخاب کنید. رایگان و بدون واترمارک.",
        eyebrow: "تغییر اندازه رایگان ویدیو",
        h1: "اندازه ویدیو را برای Instagram، TikTok و YouTube عوض کنید",
        intro: "شکلی را که پلتفرم شما می‌خواهد انتخاب کنید و AngCut ویدیو را در آن جا می‌دهد. جای خالی را با یک رنگ یا نسخه تار خود ویدیو پر کنید و خروجی بگیرید.",
        cta: "اندازه ویدیو را عوض کنید",
        steps: [
          { title: "ویدیو را بیاورید", body: "فایل را به AngCut بکشید یا از کمپیوتر انتخاب کنید. MP4، MOV، WebM و MKV کار می‌کند، اگر مرورگر شما بتواند آن را پخش کند." },
          { title: "اندازه را انتخاب کنید", body: "یک اندازه کانواس انتخاب کنید: 9:16 برای TikTok، Reels و Shorts، 1:1 یا 4:5 برای فید Instagram و 16:9 برای YouTube. بعد fit، fill یا stretch را انتخاب کنید." },
          { title: "خروجی بگیرید", body: "720p یا 1080p را انتخاب کنید و به شکل MP4 خروجی بگیرید. فایل بدون واترمارک روی دستگاه شما ذخیره می‌شود." },
        ],
        features: [
          { icon: "ratio", title: "اندازه برای هر پلتفرم", body: "16:9، 9:16، 1:1، 4:5، 4:3، 3:4، 2:3 برای Pinterest، 21:9 و 1.91:1 برای Facebook و LinkedIn. یا عرض و ارتفاع دلخواه خود را بنویسید." },
          { icon: "layers", title: "پس‌زمینه تار", body: "وقتی ویدیوی پهن را 9:16 می‌سازید، نوارهای خالی می‌ماند. آن‌ها را با نسخه تار ویدیو یا یک رنگ ساده پر کنید." },
          { icon: "sliders", title: "Fit، fill یا stretch", body: "Fit تمام تصویر را نشان می‌دهد، fill کانواس را پر می‌کند و کناره‌ها را می‌برد، stretch بدون بریدن آن را می‌کشد. کلیپ را با دست هم جابه‌جا و بزرگ یا کوچک کرده می‌توانید." },
          { icon: "monitor", title: "از 480p تا 4K", body: "کیفیت خروجی را از 480p تا 4K و تعداد فریم را از 24 تا 60 تنظیم کنید." },
          { icon: "shield", title: "روی دستگاه شما می‌ماند", body: "ویدیوی شما در مرورگر خوانده و اندازه‌اش عوض می‌شود. هیچ چیزی آپلود نمی‌شود." },
        ],
        tips: [
          "برای TikTok، Reels و Shorts از 9:16 با 1080p (1080 x 1920) استفاده کنید. تصویر واضح است و فایل زیاد سنگین نمی‌شود.",
          "در فید Instagram، 4:5 نسبت به 1:1 جای بیشتری می‌گیرد و بیشتر دیده می‌شود.",
          "اگر با fill روی آدم‌ها بریده می‌شود، به fit بروید و پس‌زمینه تار را به کار ببرید.",
          "در 15% پایین ویدیوی 9:16 متن و لوگو نگذارید. اپ‌ها آنجا دکمه و نوشته نشان می‌دهند.",
        ],
        faqs: [
          { q: "اندازه ویدیو را برای TikTok به چند تغییر بدهم؟", a: "9:16 را با 1080p انتخاب کنید که 1080 x 1920 پیکسل می‌شود. همین اندازه برای Instagram Reels و YouTube Shorts هم درست است." },
          { q: "برای تغییر اندازه ویدیو برای فید Instagram کدام نسبت بهتر است؟", a: "4:5 (1080 x 1350) بیشترین جا را در فید می‌گیرد. اگر شکل مربع را می‌خواهید، 1:1 هم خوب است." },
          { q: "آیا تغییر اندازه ویدیو قسمتی از تصویر را می‌برد؟", a: "فقط وقتی fill را انتخاب کنید. Fit تمام تصویر را نگه می‌دارد و جای خالی را با رنگ یا نسخه تار ویدیو پر می‌کند. کلیپ را در پیش‌نمایش می‌کشید و بزرگ یا کوچک می‌کنید تا انتخاب کنید چه چیزی دیده شود." },
          { q: "آیا تغییر اندازه ویدیو کیفیت را پایین می‌آورد؟", a: "خروجی گرفتن همیشه ویدیو را دوباره کدگذاری می‌کند، اما با کیفیت بالا و همان رزولوشن فرقش به سختی دیده می‌شود. بزرگ کردن ویدیوی 720p به 4K جزئیات تازه اضافه نمی‌کند." },
          { q: "آیا AngCut برای تغییر اندازه ویدیو محدودیت حجم فایل دارد؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. حافظه دستگاه و جای مرورگر محدودیت اصلی است، پس ویدیوهای خیلی طولانی 4K روی کمپیوترهای کهنه آهسته کار می‌کند." },
          { q: "آیا اندازه ویدیو را در موبایل عوض کرده می‌توانم؟", a: "بله. ویرایشگر روی موبایل و تبلت کار می‌کند. در تنظیمات بوم یک پلتفرم یا نسبت تصویر انتخاب کنید و خروجی بگیرید." },
          { q: "آیا ویدیوی تغییر اندازه‌شده واترمارک دارد؟", a: "نه. AngCut رایگان است، واترمارک نمی‌گذارد و حساب نمی‌خواهد." },
        ],
      },
    },
  },
  {
    slug: "add-music-to-video",
    tool: "add-music",
    icon: "music",
    updated: "2026-12-06",
    related: ["free-music-for-videos", "sound-effects-for-video", "text-to-speech-video", "mute-video", "video-to-mp3", "video-maker"],
    copy: {
      en: {
        navTitle: "Add music to video",
        title: "Add Music to Video Online Free, No Watermark",
        description: "Add music to video online for free. Import your MP3 or WAV, set the volume, fade it in and out, and lower the original sound. No watermark, no upload.",
        eyebrow: "Free music to video tool",
        h1: "Add music to your video",
        intro: "Add your own song, or pick one of AngCut's free tracks, drop it under your video and set how loud it plays. AngCut mixes it in your browser and exports one file.",
        cta: "Add music",
        steps: [
          { title: "Add the video and the song", body: "Drag your video and your audio file into AngCut. MP3, WAV, M4A, AAC, OGG and FLAC all work." },
          { title: "Place and set the music", body: "Drag the song onto an audio track and line it up with the waveform. Drag its edges to trim it, set the volume and add a fade in and fade out." },
          { title: "Export", body: "Export as MP4 and the music is mixed into the video. The file goes straight to your device." },
        ],
        features: [
          { icon: "audio-lines", title: "Several audio tracks", body: "Put a song on one track and sound effects on another. Each clip shows its waveform, so you can line up beats with cuts." },
          { icon: "sliders", title: "Volume from 0 to 400%", body: "Turn the music down under speech, or turn a quiet recording up. Set it per clip." },
          { icon: "timer", title: "Fade in and fade out", body: "Start the song softly and let it end gently instead of stopping hard at the last frame." },
          { icon: "volume-x", title: "Mute or lower the original sound", body: "Mute the video's own sound, turn it down, or detach it to its own track and edit it like any other audio clip." },
          { icon: "lock", title: "Nothing is uploaded", body: "Your video and your music stay on your device. AngCut does its work in the browser." },
        ],
        tips: [
          "Set background music to about 20-30% when someone is talking, so the voice stays clear.",
          "Add a 1-2 second fade out at the end. It sounds finished even if the song is cut short.",
          "Use the waveform peaks to line up cuts with the beat of the song.",
          "Only use music you have the rights to. Platforms can mute or block videos with copyrighted songs.",
        ],
        faqs: [
          { q: "Which audio formats can I use to add music to a video?", a: "MP3, WAV, M4A, AAC, OGG and FLAC. If a song plays in your browser, it should import." },
          { q: "Does AngCut have free music I can add to my video?", a: "Yes. The Audio panel has 6 free tracks (upbeat, lo-fi, calm, cinematic, bright and hip-hop) and 12 sound effects, made by AngCut and free to use in any video without credit. You can also add your own audio files." },
          { q: "How do I keep the original sound when I add music to a video?", a: "Leave the video's sound on and lower the music's volume. Or detach the audio to its own track and set both volumes separately." },
          { q: "Can I add more than one song to a video?", a: "Yes. Place songs one after another on the same track, or use several audio tracks to layer music and sound effects." },
          { q: "What if the song is longer than my video?", a: "Drag the right edge of the music clip to where the video ends, then add a fade out so it doesn't stop suddenly." },
          { q: "Is my music uploaded when I add it to a video?", a: "No. The video and the song are read in your browser and the finished file is saved on your device." },
          { q: "Will a video with added music have a watermark?", a: "No. Exports from AngCut have no watermark and you don't need an account." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو ته موسیقي ورزیاتول",
        title: "ویډیو ته موسیقي ورزیاتول، وړیا او بې واټرمارک",
        description: "ویډیو ته په وړیا ډول موسیقي ورزیاته کړئ. خپل MP3 یا WAV راوړئ، غږ یې برابر کړئ، fade ورکړئ او اصلي غږ ټیټ کړئ. پرته له واټرمارک او اپلوډ.",
        eyebrow: "وړیا د موسیقۍ ورزیاتولو وسیله",
        h1: "خپلې ویډیو ته موسیقي ورزیاته کړئ",
        intro: "خپله سندره راوړئ، یا د AngCut له وړیا ټریکونو یو وټاکئ، د ویډیو لاندې یې کېږدئ او وټاکئ چې څومره لوړ واورېدل شي. AngCut یې په براوزر کې ګډوي او یو فایل ایکسپورټ کوي.",
        cta: "موسیقي ورزیاته کړئ",
        steps: [
          { title: "ویډیو او سندره راوړئ", body: "خپله ویډیو او غږیز فایل AngCut ته کش کړئ. MP3، WAV، M4A، AAC، OGG او FLAC ټول کار کوي." },
          { title: "موسیقي ځای پر ځای او برابره کړئ", body: "سندره د غږ پټې ته کش کړئ او د غږ د څپو له مخې یې برابره کړئ. د لنډولو لپاره یې غاړې کش کړئ، غږ یې وټاکئ او fade in او fade out ورکړئ." },
          { title: "ایکسپورټ کړئ", body: "د MP4 په بڼه یې ایکسپورټ کړئ، موسیقي به له ویډیو سره یوځای شي. فایل نېغ ستاسو وسیلې ته ځي." },
        ],
        features: [
          { icon: "audio-lines", title: "څو غږیزې پټې", body: "سندره په یوه پټه او غږیز اغېزې په بله کېږدئ. هر کلیپ د غږ څپې ښيي، نو بدلونونه د سندرې له وهلو سره برابرولی شئ." },
          { icon: "sliders", title: "غږ له 0 تر 400%", body: "د خبرو پر مهال موسیقي ټیټه کړئ، یا یو کمزوری غږ لوړ کړئ. دا د هر کلیپ لپاره جلا ټاکل کېږي." },
          { icon: "timer", title: "Fade in او fade out", body: "سندره ورو پیل کړئ او په نرمۍ یې پای ته ورسوئ، نه دا چې په وروستي فریم کې ناڅاپه ودرېږي." },
          { icon: "volume-x", title: "اصلي غږ بند یا ټیټ کړئ", body: "د ویډیو خپل غږ بند یا ټیټ کړئ، یا یې جلا پټې ته جدا کړئ او د نورو غږیزو کلیپونو په څېر یې سم کړئ." },
          { icon: "lock", title: "هېڅ شی اپلوډ نه کېږي", body: "ستاسو ویډیو او موسیقي ستاسو په وسیله کې پاتې کېږي. AngCut خپل کار په براوزر کې کوي." },
        ],
        tips: [
          "کله چې څوک خبرې کوي، د شالید موسیقي شاوخوا 20-30% ته ټیټه کړئ څو غږ یې روښانه پاتې شي.",
          "په پای کې 1-2 ثانیې fade out ورکړئ. که سندره نیمګړې هم پرې شي، بشپړه ښکاري.",
          "د غږ د څپو لوړې څوکې وکاروئ څو بدلونونه د سندرې له وهلو سره برابر کړئ.",
          "یوازې هغه موسیقي وکاروئ چې د کارولو حق یې لرئ. پلیټفارمونه کولی شي د کاپي رایټ لرونکو سندرو ویډیوګانې بې غږه یا بندې کړي.",
        ],
        faqs: [
          { q: "ویډیو ته د موسیقۍ ورزیاتولو لپاره کوم غږیز فارمټونه کارولی شم؟", a: "MP3، WAV، M4A، AAC، OGG او FLAC. که یوه سندره ستاسو په براوزر کې غږېږي، باید راوړل یې هم وشي." },
          { q: "ایا AngCut وړیا موسیقي لري چې ویډیو ته یې ورزیاته کړم؟", a: "هو. د غږ پینل ۶ وړیا ټریکونه (خوشاله، لو-فای، آرام، سینمايي، روښانه او هیپ-هاپ) او ۱۲ غږیزې اغېزې لري، د AngCut جوړې او په هر ویډیو کې پرته له نوم یادولو وړیا. خپل غږیز فایلونه هم ورزیاتولای شئ." },
          { q: "ویډیو ته د موسیقۍ ورزیاتولو پر مهال اصلي غږ څنګه وساتم؟", a: "د ویډیو غږ روښانه پرېږدئ او د موسیقۍ غږ ټیټ کړئ. یا یې غږ جلا پټې ته جدا کړئ او د دواړو غږ بېل بېل وټاکئ." },
          { q: "ایا یوې ویډیو ته له یوې ډېرې سندرې ورزیاتولی شم؟", a: "هو. سندرې په یوه پټه کې یو د بل پسې کېږدئ، یا موسیقي او غږیز اغېزې په څو پټو کې سره یوځای کړئ." },
          { q: "که سندره زما تر ویډیو اوږده وي، څه وکړم؟", a: "د موسیقۍ کلیپ ښۍ غاړه تر هغه ځایه کش کړئ چې ویډیو پکې پای ته رسېږي، بیا fade out ورکړئ څو ناڅاپه ونه درېږي." },
          { q: "ایا ویډیو ته د ورزیاتولو پر مهال زما موسیقي اپلوډ کېږي؟", a: "نه. ویډیو او سندره ستاسو په براوزر کې لوستل کېږي او بشپړ فایل ستاسو په وسیله کې ساتل کېږي." },
          { q: "ایا هغه ویډیو چې موسیقي ورته ورزیاته شوې واټرمارک لري؟", a: "نه. له AngCut څخه ایکسپورټ شوې ویډیوګانې واټرمارک نه لري او حساب ته اړتیا نشته." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "افزودن موسیقی به ویدیو",
        title: "افزودن موسیقی به ویدیو، رایگان و بدون واترمارک",
        description: "به‌طور رایگان به ویدیو موسیقی اضافه کنید. MP3 یا WAV خود را بیاورید، صدا را تنظیم کنید، fade بدهید و صدای اصلی را کم کنید. بدون واترمارک و آپلود.",
        eyebrow: "ابزار رایگان افزودن موسیقی",
        h1: "به ویدیوی خود موسیقی اضافه کنید",
        intro: "آهنگ خود را بیاورید یا یکی از قطعه‌های رایگان AngCut را انتخاب کنید، زیر ویدیو بگذارید و تعیین کنید چقدر بلند شنیده شود. AngCut آن را در مرورگر ترکیب می‌کند و یک فایل خروجی می‌دهد.",
        cta: "موسیقی اضافه کنید",
        steps: [
          { title: "ویدیو و آهنگ را بیاورید", body: "ویدیو و فایل صوتی خود را به AngCut بکشید. MP3، WAV، M4A، AAC، OGG و FLAC همه کار می‌کند." },
          { title: "موسیقی را بگذارید و تنظیم کنید", body: "آهنگ را روی یک ترک صوتی بکشید و با موج صدا هماهنگ کنید. برای کوتاه کردن، کناره‌هایش را بکشید، صدا را تنظیم کنید و fade in و fade out بدهید." },
          { title: "خروجی بگیرید", body: "به شکل MP4 خروجی بگیرید و موسیقی با ویدیو یکی می‌شود. فایل مستقیم روی دستگاه شما می‌رود." },
        ],
        features: [
          { icon: "audio-lines", title: "چند ترک صوتی", body: "آهنگ را روی یک ترک و صداهای کوتاه را روی ترک دیگر بگذارید. هر کلیپ موج صدایش را نشان می‌دهد تا برش‌ها را با ضرب آهنگ هماهنگ کنید." },
          { icon: "sliders", title: "صدا از 0 تا 400%", body: "زیر صحبت، موسیقی را کم کنید یا صدای ضعیف را بلند کنید. برای هر کلیپ جدا تنظیم می‌شود." },
          { icon: "timer", title: "Fade in و fade out", body: "آهنگ را آرام شروع کنید و نرم تمام کنید، نه این‌که در فریم آخر ناگهان قطع شود." },
          { icon: "volume-x", title: "صدای اصلی را خاموش یا کم کنید", body: "صدای خود ویدیو را خاموش یا کم کنید، یا آن را به ترک جدا ببرید و مثل هر کلیپ صوتی دیگر ویرایش کنید." },
          { icon: "lock", title: "هیچ چیزی آپلود نمی‌شود", body: "ویدیو و موسیقی شما روی دستگاه خودتان می‌ماند. AngCut کارش را در مرورگر انجام می‌دهد." },
        ],
        tips: [
          "وقتی کسی گپ می‌زند، موسیقی پس‌زمینه را حدود 20-30% بگذارید تا صدا واضح بماند.",
          "در آخر 1-2 ثانیه fade out بدهید. حتی اگر آهنگ نیمه قطع شود، کامل به نظر می‌رسد.",
          "از قله‌های موج صدا استفاده کنید تا برش‌ها را با ضرب آهنگ هماهنگ کنید.",
          "فقط موسیقی‌ای را به کار ببرید که حق استفاده‌اش را دارید. پلتفرم‌ها ویدیوهای دارای آهنگ کاپی‌رایت را بی‌صدا یا مسدود کرده می‌توانند.",
        ],
        faqs: [
          { q: "برای افزودن موسیقی به ویدیو کدام فارمت‌های صوتی را به کار برده می‌توانم؟", a: "MP3، WAV، M4A، AAC، OGG و FLAC. اگر آهنگی در مرورگر شما پخش شود، باید وارد هم شود." },
          { q: "آیا AngCut موسیقی رایگان برای افزودن به ویدیو دارد؟", a: "بله. پنل صدا ۶ قطعه‌ی رایگان (شاد، لو-فای، آرام، سینمایی، روشن و هیپ‌هاپ) و ۱۲ افکت صوتی دارد که ساخته‌ی AngCut هستند و در هر ویدیو بدون ذکر نام رایگان‌اند. فایل‌های صوتی خودتان را هم می‌توانید اضافه کنید." },
          { q: "هنگام افزودن موسیقی به ویدیو صدای اصلی را چطور نگه دارم؟", a: "صدای ویدیو را روشن بگذارید و صدای موسیقی را کم کنید. یا صدا را به ترک جدا ببرید و صدای هر دو را جدا تنظیم کنید." },
          { q: "آیا به یک ویدیو بیشتر از یک آهنگ اضافه کرده می‌توانم؟", a: "بله. آهنگ‌ها را پشت هم روی یک ترک بگذارید، یا موسیقی و صداهای دیگر را روی چند ترک با هم ترکیب کنید." },
          { q: "اگر آهنگ از ویدیوی من درازتر باشد چه کنم؟", a: "کناره راست کلیپ موسیقی را تا جایی بکشید که ویدیو تمام می‌شود، بعد fade out بدهید تا ناگهان قطع نشود." },
          { q: "آیا هنگام افزودن به ویدیو، موسیقی من آپلود می‌شود؟", a: "نه. ویدیو و آهنگ در مرورگر شما خوانده می‌شود و فایل نهایی روی دستگاه شما ذخیره می‌شود." },
          { q: "آیا ویدیویی که به آن موسیقی اضافه شده واترمارک دارد؟", a: "نه. خروجی‌های AngCut واترمارک ندارد و به حساب نیاز ندارید." },
        ],
      },
    },
  },
  {
    slug: "add-text-to-video",
    tool: "add-text",
    icon: "type",
    updated: "2026-12-06",
    related: ["video-maker", "add-music-to-video", "resize-video", "trim-video", "video-to-gif"],
    copy: {
      en: {
        navTitle: "Add text to video",
        title: "Add Text to Video Online Free, No Watermark",
        description: "Add text to video online for free: titles, captions and labels with 16 fonts, outline, shadow and a background box. No watermark, files stay on your device.",
        eyebrow: "Free text on video tool",
        h1: "Add text to your video",
        intro: "Put a title, a caption or a name label on your video and choose exactly when it shows. Pick a font, a colour and a style, then export.",
        cta: "Add text",
        steps: [
          { title: "Add your video", body: "Drag your video into AngCut. It goes on the timeline and the text panel opens." },
          { title: "Type and style your text", body: "Pick a preset (title, subtitle, caption or lower label) and type. Change the font, size, colour and alignment, and drag the text where you want it on the preview." },
          { title: "Set the timing and export", body: "Drag the edges of the text clip on the timeline to set when it appears and disappears. Then export as MP4." },
        ],
        features: [
          { icon: "type", title: "16 free fonts", body: "Clean, bold and handwritten styles, with bold, italic, letter spacing and line height." },
          { icon: "palette", title: "Outline, shadow and background box", body: "Keep text readable on busy footage with an outline, a soft shadow or a solid box behind it." },
          { icon: "layers", title: "Ready-made presets", body: "Title, subtitle, caption and lower label presets give you a good start. Change anything after." },
          { icon: "timer", title: "Show text when you want", body: "Each piece of text is its own clip. Drag its edges to set the timing, and add a fade in or slide in." },
          { icon: "shield", title: "Free and private", body: "No watermark, no account, and your video never leaves your device." },
        ],
        tips: [
          "Keep each line short: 5-7 words is easy to read on a phone.",
          "On bright or busy footage, turn on the background box or an outline. White text alone gets lost.",
          "Leave text on screen for at least 2 seconds, plus about 1 second for every 5 words.",
          "For TikTok and Reels, keep text in the middle of the frame, away from the buttons on the right and the caption at the bottom.",
        ],
        faqs: [
          { q: "Can I choose when text appears in my video?", a: "Yes. Each text is a clip on the timeline. Drag its left edge to where it should appear and its right edge to where it should disappear." },
          { q: "Which fonts can I use to add text to a video?", a: "AngCut has 16 free fonts built in. You can also set bold, italic, size, colour, letter spacing and line height." },
          { q: "Can AngCut add subtitles to a video automatically?", a: "Yes: Auto captions in the Captions panel writes timed lines from the speech, in your browser. You can also type caption lines on a captions track, or import an SRT or VTT file, pick one style for every line and burn them in or export them as a file." },
          { q: "How do I make text on a video easier to read?", a: "Add an outline or a shadow, or turn on the background box behind the text. A larger size and a bold font help on small screens." },
          { q: "Can I add more than one text to the same video?", a: "Yes. Add as many text clips as you need. Put them on different tracks if you want two lines on screen at the same time." },
          { q: "Does adding text to a video reduce its quality?", a: "Exporting re-encodes the video. At the high quality setting and the same resolution, the difference is very hard to see." },
          { q: "Is there a watermark when I add text to a video with AngCut?", a: "No. The only text on your video is the text you add." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو ته متن ورزیاتول",
        title: "ویډیو ته متن ورزیاتول، وړیا او بې واټرمارک",
        description: "ویډیو ته په وړیا ډول متن ورزیات کړئ: سرلیکونه، لیکنې او نومونه، له 16 فونټونو، outline، سیوري او شالید بکس سره. بې واټرمارک، فایل مو په وسیله کې پاتې کېږي.",
        eyebrow: "وړیا په ویډیو د متن لیکلو وسیله",
        h1: "خپلې ویډیو ته متن ورزیات کړئ",
        intro: "په خپله ویډیو سرلیک، لیکنه یا د نوم لیبل کېږدئ او پخپله وټاکئ چې کله ښکاره شي. فونټ، رنګ او بڼه وټاکئ، بیا یې ایکسپورټ کړئ.",
        cta: "متن ورزیات کړئ",
        steps: [
          { title: "ویډیو راوړئ", body: "خپله ویډیو AngCut ته کش کړئ. ویډیو تایم‌لاین ته ځي او د متن پینل پرانیستل کېږي." },
          { title: "متن ولیکئ او بڼه یې جوړه کړئ", body: "یوه بڼه وټاکئ (سرلیک، فرعي سرلیک، لیکنه یا ښکتنی لیبل) او ولیکئ. فونټ، اندازه، رنګ او ترتیب یې بدل کړئ او متن په مخکتنه کې خپل ځای ته کش کړئ." },
          { title: "وخت یې وټاکئ او ایکسپورټ کړئ", body: "په تایم‌لاین کې د متن کلیپ غاړې کش کړئ څو وټاکئ چې کله ښکاره او کله پټ شي. بیا یې د MP4 په بڼه ایکسپورټ کړئ." },
        ],
        features: [
          { icon: "type", title: "16 وړیا فونټونه", body: "ساده، پنډ او لاسي لیک ته ورته بڼې، له پنډ، کوږ، د تورو ترمنځ واټن او د کرښو ترمنځ واټن سره." },
          { icon: "palette", title: "Outline، سیوري او شالید بکس", body: "په ګڼه ګوڼه صحنو کې متن د outline، نرم سیوري یا شاته یو بکس په مرسته د لوستلو وړ وساتئ." },
          { icon: "layers", title: "چمتو بڼې", body: "د سرلیک، فرعي سرلیک، لیکنې او ښکتني لیبل چمتو بڼې ښه پیل درکوي. وروسته هر څه بدلولی شئ." },
          { icon: "timer", title: "متن هغه وخت ښکاره کړئ چې غواړئ", body: "هره لیکنه خپل جلا کلیپ دی. د وخت ټاکلو لپاره یې غاړې کش کړئ او fade in یا slide in ورکړئ." },
          { icon: "shield", title: "وړیا او خوندي", body: "واټرمارک نشته، حساب ته اړتیا نشته، او ستاسو ویډیو هېڅکله له وسیلې نه وځي." },
        ],
        tips: [
          "هره کرښه لنډه وساتئ: 5-7 کلمې په موبایل کې په اسانۍ لوستل کېږي.",
          "په روښانه یا ګڼه ګوڼه صحنو کې شالید بکس یا outline فعال کړئ. یوازې سپین متن ورک کېږي.",
          "متن لږ تر لږه 2 ثانیې په سکرین پرېږدئ، او د هرو 5 کلمو لپاره شاوخوا 1 ثانیه نوره.",
          "د TikTok او Reels لپاره متن د صحنې په منځ کې کېږدئ، له ښي اړخ تڼیو او ښکته لیکنې څخه لرې.",
        ],
        faqs: [
          { q: "ایا ټاکلی شم چې متن زما په ویډیو کې کله ښکاره شي؟", a: "هو. هر متن په تایم‌لاین کې یو کلیپ دی. کیڼه غاړه یې هغه ځای ته کش کړئ چې باید ښکاره شي او ښۍ غاړه یې هغه ځای ته چې باید پټ شي." },
          { q: "ویډیو ته د متن ورزیاتولو لپاره کوم فونټونه کارولی شم؟", a: "AngCut کې 16 وړیا فونټونه شته. همدارنګه پنډ، کوږ، اندازه، رنګ، د تورو ترمنځ واټن او د کرښو ترمنځ واټن ټاکلی شئ." },
          { q: "ایا AngCut ویډیو ته په اتومات ډول زیرنویس ورزیاتولی شي؟", a: "هو: د «لاندې لیکنې» برخه کې «خپلکاره سرلیکونه» له خبرو څخه د وخت لرونکې کرښې ستاسو په براوزر کې لیکي. همداراز کولی شئ د لاندې لیکنو په ټریک کې کرښې ولیکئ، یا SRT او VTT فایل راوړئ، د ټولو کرښو لپاره یو ډول وټاکئ او پر ویډیو یې ولیکئ یا جلا فایل یې اېکسپورټ کړئ." },
          { q: "په ویډیو کې متن څنګه د لوستلو لپاره اسانه کړم؟", a: "Outline یا سیوري ورزیات کړئ، یا د متن شاته شالید بکس فعال کړئ. لویه اندازه او پنډ فونټ په کوچنیو سکرینونو کې مرسته کوي." },
          { q: "ایا یوې ویډیو ته له یوه ډېر متنونه ورزیاتولی شم؟", a: "هو. هر څومره چې اړتیا وي د متن کلیپونه ورزیات کړئ. که غواړئ دوه کرښې په یو وخت ښکاره شي، په بېلو پټو یې کېږدئ." },
          { q: "ایا ویډیو ته متن ورزیاتول کیفیت کموي؟", a: "ایکسپورټ ویډیو بیا کوډ کوي. په لوړ کیفیت او هماغه ریزولوشن کې توپیر ډېر په سختۍ لیدل کېږي." },
          { q: "کله چې په AngCut کې ویډیو ته متن ورزیاتوم، واټرمارک پرې لګېږي؟", a: "نه. ستاسو په ویډیو یوازې هغه متن وي چې تاسو پخپله ورزیات کړی." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "افزودن متن به ویدیو",
        title: "افزودن متن به ویدیو، رایگان و بدون واترمارک",
        description: "به‌طور رایگان به ویدیو متن اضافه کنید: عنوان، نوشته و برچسب نام با 16 فونت، outline، سایه و جعبه پس‌زمینه. بدون واترمارک، فایل روی دستگاه شما می‌ماند.",
        eyebrow: "ابزار رایگان نوشتن روی ویدیو",
        h1: "به ویدیوی خود متن اضافه کنید",
        intro: "روی ویدیو عنوان، نوشته یا برچسب نام بگذارید و دقیق تعیین کنید چه وقت دیده شود. فونت، رنگ و شکل را انتخاب کنید و خروجی بگیرید.",
        cta: "متن اضافه کنید",
        steps: [
          { title: "ویدیو را بیاورید", body: "ویدیوی خود را به AngCut بکشید. ویدیو روی تایم‌لاین می‌رود و پنل متن باز می‌شود." },
          { title: "متن را بنویسید و شکل بدهید", body: "یک قالب انتخاب کنید (عنوان، زیرعنوان، نوشته یا برچسب پایین) و بنویسید. فونت، اندازه، رنگ و ترازبندی را عوض کنید و متن را در پیش‌نمایش به جایش بکشید." },
          { title: "زمان را تعیین کنید و خروجی بگیرید", body: "کناره‌های کلیپ متن را روی تایم‌لاین بکشید تا تعیین کنید چه وقت ظاهر و پنهان شود. بعد به شکل MP4 خروجی بگیرید." },
        ],
        features: [
          { icon: "type", title: "16 فونت رایگان", body: "سبک‌های ساده، ضخیم و دست‌نویس، با ضخیم، کج، فاصله حروف و فاصله سطرها." },
          { icon: "palette", title: "Outline، سایه و جعبه پس‌زمینه", body: "روی تصویرهای شلوغ، متن را با outline، سایه نرم یا یک جعبه پشت آن خوانا نگه دارید." },
          { icon: "layers", title: "قالب‌های آماده", body: "قالب‌های عنوان، زیرعنوان، نوشته و برچسب پایین شروع خوبی است. بعداً هر چیزی را عوض کرده می‌توانید." },
          { icon: "timer", title: "متن را هر وقت خواستید نشان بدهید", body: "هر متن کلیپ جداگانه است. برای تعیین زمان کناره‌هایش را بکشید و fade in یا slide in بدهید." },
          { icon: "shield", title: "رایگان و خصوصی", body: "بدون واترمارک، بدون حساب، و ویدیوی شما هرگز از دستگاه بیرون نمی‌رود." },
        ],
        tips: [
          "هر سطر را کوتاه نگه دارید: 5-7 کلمه در موبایل به آسانی خوانده می‌شود.",
          "روی تصویر روشن یا شلوغ، جعبه پس‌زمینه یا outline را روشن کنید. متن سفید تنها گم می‌شود.",
          "متن را دست‌کم 2 ثانیه روی صفحه بگذارید و برای هر 5 کلمه حدود 1 ثانیه بیشتر.",
          "برای TikTok و Reels متن را وسط تصویر بگذارید، دور از دکمه‌های سمت راست و نوشته پایین.",
        ],
        faqs: [
          { q: "آیا تعیین کرده می‌توانم متن چه وقت در ویدیوی من ظاهر شود؟", a: "بله. هر متن یک کلیپ روی تایم‌لاین است. کناره چپ آن را به جایی بکشید که باید ظاهر شود و کناره راستش را به جایی که باید پنهان شود." },
          { q: "برای افزودن متن به ویدیو کدام فونت‌ها را به کار برده می‌توانم؟", a: "AngCut 16 فونت رایگان دارد. ضخیم، کج، اندازه، رنگ، فاصله حروف و فاصله سطرها را هم تنظیم کرده می‌توانید." },
          { q: "آیا AngCut به‌طور خودکار به ویدیو زیرنویس اضافه می‌کند؟", a: "بله: «زیرنویس خودکار» در پنل زیرنویس از گفتار، داخل مرورگر شما، سطرهای زمان‌دار می‌نویسد. همچنین می‌توانید خط‌های زیرنویس را روی تراک زیرنویس بنویسید یا فایل SRT و VTT وارد کنید، برای همه خط‌ها یک سبک بگذارید و آن را روی ویدیو بنویسید یا جداگانه خروجی بگیرید." },
          { q: "متن روی ویدیو را چطور خواناتر کنم؟", a: "Outline یا سایه اضافه کنید، یا جعبه پس‌زمینه پشت متن را روشن کنید. اندازه بزرگ‌تر و فونت ضخیم در صفحه‌های کوچک کمک می‌کند." },
          { q: "آیا به یک ویدیو بیشتر از یک متن اضافه کرده می‌توانم؟", a: "بله. هر تعداد کلیپ متن که لازم دارید اضافه کنید. اگر دو سطر را هم‌زمان می‌خواهید، آن‌ها را روی ترک‌های جدا بگذارید." },
          { q: "آیا افزودن متن به ویدیو کیفیت را کم می‌کند؟", a: "خروجی گرفتن ویدیو را دوباره کدگذاری می‌کند. با کیفیت بالا و همان رزولوشن، فرقش خیلی به سختی دیده می‌شود." },
          { q: "وقتی با AngCut به ویدیو متن اضافه می‌کنم، واترمارک می‌خورد؟", a: "نه. روی ویدیوی شما فقط متنی است که خودتان اضافه کرده‌اید." },
        ],
      },
    },
  },
  {
    slug: "rotate-video",
    tool: "rotate",
    icon: "rotate-cw",
    updated: "2026-12-06",
    related: ["crop-video", "resize-video", "trim-video", "video-converter", "compress-video"],
    copy: {
      en: {
        navTitle: "Rotate video",
        title: "Rotate Video Online Free, No Watermark",
        description:
          "Rotate a video 90 or 180 degrees, or flip it, free in your browser. Fix sideways phone videos with no watermark and no upload, then save as MP4.",
        eyebrow: "Rotate and flip video",
        h1: "Rotate and flip a video online, free",
        intro:
          "Fix a video that plays sideways or upside down, or mirror it. AngCut runs in your browser, so the file stays on your device and the result has no watermark.",
        cta: "Rotate a video",
        steps: [
          {
            title: "Add your video",
            body: "Drag the file into AngCut or click to pick it. MP4, MOV, WebM and MKV work when your browser can play the codec.",
          },
          {
            title: "Rotate or flip it",
            body: "Select the clip and press the rotate 90° button until it looks right. Use flip horizontal or flip vertical to mirror it, or type any angle in the rotation field.",
          },
          {
            title: "Match the canvas and export",
            body: "If a tall video is now wide, switch the canvas to 16:9 (or 9:16 the other way). Then click Export and save it as MP4 or WebM.",
          },
        ],
        features: [
          { icon: "rotate-cw", title: "Rotate 90° in one click", body: "Turn the clip a quarter turn each time you press the button: 90, 180 or 270 degrees." },
          { icon: "flip-horizontal", title: "Flip horizontal and vertical", body: "Mirror a selfie video so text reads the right way, or turn a clip upside down." },
          { icon: "sliders", title: "Any angle you need", body: "Type an exact rotation in the number field or drag the handle on the preview to straighten a tilted shot." },
          { icon: "ratio", title: "Canvas that fits the result", body: "Pick 16:9, 9:16, 1:1 or 4:5 so the rotated video fills the frame instead of sitting in black bars." },
          { icon: "lock", title: "No upload, no watermark", body: "The video is read and saved in your browser. Nothing is sent to a server and nothing is stamped on it." },
        ],
        tips: [
          "Phone videos often look sideways because of how the phone was held. Rotate 90° once or twice, then check the preview before you export.",
          "After rotating a portrait video to landscape, set the canvas to 16:9 so it fills the screen. For TikTok or Reels, keep it 9:16.",
          "Free rotation (like 3°) leaves empty corners. Scale the clip up a little, or set the background to a blurred copy of the video.",
          "Flipping mirrors any text in the shot. Flip selfie clips only when the text in them reads backwards.",
        ],
        faqs: [
          { q: "Can I rotate a video 90 degrees and save it?", a: "Yes. Select the clip, press rotate 90° once, and export. The saved MP4 or WebM plays the right way in every player." },
          { q: "Why does my phone video play sideways and how do I rotate it back?", a: "Some files keep the turn as a note that not every player reads. Open the video in AngCut, rotate it until it looks right in the preview, then export a new file with the turn built in." },
          { q: "Can I flip a video like a mirror?", a: "Yes. Use flip horizontal to swap left and right, or flip vertical to turn it upside down. You can rotate and flip the same clip." },
          { q: "Does rotating a video lower its quality?", a: "AngCut has to encode a new file, so there is a small change. Pick the high quality setting and the same resolution as the original and you will not see a difference in normal viewing." },
          { q: "Is there a size limit for videos I rotate?", a: "AngCut sets no limit. The practical limit is your device's memory and free browser storage, so very long 4K files work best on a computer with plenty of space." },
          { q: "Can I rotate a video on my phone?", a: "Yes. AngCut works on phones and tablets. Select the clip, tap Edit under the timeline and use the rotate and flip buttons, then export." },
          { q: "Do I need an account to rotate a video?", a: "No. Open the editor, rotate the video and export. There is no sign-up, no watermark and no limit on exports." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو وګرځوئ",
        title: "ویډیو آنلاین وګرځوئ، وړیا او بې واټرمارکه",
        description:
          "ویډیو 90 یا 180 درجې وګرځوئ یا یې اړول شوې کړئ، وړیا په براوزر کې. د موبایل اړخ ته پرتې ویډیوګانې سمې کړئ، پرته له واټرمارک او اپلوډ، او MP4 یې ثبت کړئ.",
        eyebrow: "ویډیو ګرځول او اړول",
        h1: "ویډیو آنلاین وګرځوئ او اړول یې کړئ، وړیا",
        intro:
          "هغه ویډیو سمه کړئ چې اړخ ته یا سرچپه ښکاري، یا یې د هندارې په څېر واړوئ. AngCut ستاسو په براوزر کې کار کوي، نو فایل ستاسو په وسیله پاتې کېږي او واټرمارک نه لري.",
        cta: "ویډیو وګرځوئ",
        steps: [
          {
            title: "خپله ویډیو راوړئ",
            body: "فایل AngCut ته راکش کړئ یا یې وټاکئ. MP4، MOV، WebM او MKV کار کوي، که ستاسو براوزر یې کوډیک چلولی شي.",
          },
          {
            title: "ویډیو وګرځوئ یا یې واړوئ",
            body: "کلیپ وټاکئ او د 90° ګرځولو تڼۍ دومره کېکاږئ چې سمه شي. د هندارې په څېر اړولو لپاره افقي یا عمودي اړول وکاروئ، یا د ګرځولو په خانه کې هره درجه ولیکئ.",
          },
          {
            title: "کینوس برابر کړئ او ایکسپورټ کړئ",
            body: "که اوږده ویډیو اوس پلنه شوې وي، کینوس 16:9 ته واړوئ (یا برعکس 9:16 ته). بیا «ایکسپورټ» کېکاږئ او MP4 یا WebM یې ثبت کړئ.",
          },
        ],
        features: [
          { icon: "rotate-cw", title: "په یوه کلیک 90° ګرځول", body: "هر ځل چې تڼۍ کېکاږئ، کلیپ یوه څلورمه برخه ګرځي: 90، 180 یا 270 درجې." },
          { icon: "flip-horizontal", title: "افقي او عمودي اړول", body: "د سېلفي ویډیو د هندارې حالت سم کړئ چې لیکنه سمه ولوستل شي، یا کلیپ سرچپه کړئ." },
          { icon: "sliders", title: "هره زاویه چې غواړئ", body: "د ګرځولو دقیقه درجه په خانه کې ولیکئ یا په مخکتنه کې دستګیره کش کړئ، څو کږ انځور سم شي." },
          { icon: "ratio", title: "د پایلې سره سم کینوس", body: "16:9، 9:16، 1:1 یا 4:5 وټاکئ، څو ګرځول شوې ویډیو ټول چوکاټ ډک کړي او تور سرحدونه پاتې نه شي." },
          { icon: "lock", title: "نه اپلوډ، نه واټرمارک", body: "ویډیو ستاسو په براوزر کې لوستل کېږي او ثبتېږي. سرور ته څه نه لېږل کېږي او په ویډیو هېڅ نښه نه لګېږي." },
        ],
        tips: [
          "د موبایل ویډیوګانې ډېری وخت د موبایل د نیولو له امله اړخ ته ښکاري. یو یا دوه ځله 90° یې وګرځوئ او له ایکسپورټ مخکې مخکتنه وګورئ.",
          "کله چې ولاړه ویډیو پرته کړئ، کینوس 16:9 ته واړوئ څو پرده ډکه کړي. د TikTok یا Reels لپاره یې 9:16 پرېږدئ.",
          "ازاده ګرځونه (لکه 3°) کونجونه خالي پرېږدي. کلیپ لږ لوی کړئ، یا شالید د ویډیو ړوند (blur) کاپي ته واړوئ.",
          "اړول په انځور کې لیکنه هم سرچپه کوي. سېلفي کلیپونه یوازې هغه وخت واړوئ چې لیکنه پکې سرچپه ښکاري.",
        ],
        faqs: [
          { q: "ایا ویډیو 90 درجې ګرځولی او ثبتولی شم؟", a: "هو. کلیپ وټاکئ، یو ځل د 90° تڼۍ کېکاږئ او ایکسپورټ یې کړئ. ثبت شوې MP4 یا WebM په هر پلېیر کې سمه چلېږي." },
          { q: "زما د موبایل ویډیو ولې اړخ ته چلېږي او څنګه یې بېرته سمه وګرځوم؟", a: "ځینې فایلونه ګرځونه یوازې د یوې یادښت په توګه ساتي چې ټول پلېیرونه یې نه لولي. ویډیو په AngCut کې پرانیزئ، تر هغه یې وګرځوئ چې په مخکتنه کې سمه شي، بیا نوی فایل ایکسپورټ کړئ چې ګرځونه پکې ثابته وي." },
          { q: "ایا ویډیو د هندارې په څېر اړولی شم؟", a: "هو. د چپ او ښي بدلولو لپاره افقي اړول، او د سرچپه کولو لپاره عمودي اړول وکاروئ. یو کلیپ هم ګرځولی او هم اړولی شئ." },
          { q: "ایا د ویډیو ګرځول یې کیفیت کموي؟", a: "AngCut باید نوی فایل جوړ کړي، نو لږ بدلون راځي. لوړ کیفیت او د اصلي ویډیو په اندازه ریزولوشن وټاکئ، په عادي کتنه کې به توپیر ونه وینئ." },
          { q: "ایا د ګرځولو لپاره د ویډیو اندازې کوم حد لري؟", a: "AngCut هېڅ حد نه ټاکي. عملي حد ستاسو د وسیلې حافظه او د براوزر خالي ځای دی، نو اوږده 4K فایلونه په داسې کمپیوټر ښه چلېږي چې کافي ځای ولري." },
          { q: "ایا په موبایل کې ویډیو ګرځولی شم؟", a: "هو. AngCut په موبایل او ټابلېټ کار کوي. کلیپ وټاکئ، د ټایملاین لاندې «سمول» ووهئ او د ګرځولو او اړولو تڼۍ وکاروئ، بیا اېکسپورټ کړئ." },
          { q: "ایا د ویډیو ګرځولو لپاره حساب ته اړتیا شته؟", a: "نه. اېډیټر پرانیزئ، ویډیو وګرځوئ او ایکسپورټ یې کړئ. نه نوم لیکنه شته، نه واټرمارک او نه د ایکسپورټ حد." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "چرخاندن ویدیو",
        title: "چرخاندن ویدیو آنلاین، رایگان و بدون واترمارک",
        description:
          "ویدیو را 90 یا 180 درجه بچرخانید یا برعکس کنید، رایگان در مرورگر. ویدیوهای کج موبایل را بدون واترمارک و بدون آپلود درست کنید و MP4 ذخیره کنید.",
        eyebrow: "چرخاندن و برعکس کردن ویدیو",
        h1: "ویدیو را آنلاین بچرخانید و برعکس کنید، رایگان",
        intro:
          "ویدیویی را که پهلو یا چپه نشان داده می‌شود درست کنید، یا آن را مانند آینه برعکس کنید. AngCut در مرورگر شما کار می‌کند، پس فایل روی دستگاه شما می‌ماند و واترمارک ندارد.",
        cta: "ویدیو را بچرخانید",
        steps: [
          {
            title: "ویدیوی خود را بیاورید",
            body: "فایل را به AngCut بکشید یا انتخابش کنید. MP4، MOV، WebM و MKV کار می‌کند، اگر مرورگر شما کودک آن را پخش کرده بتواند.",
          },
          {
            title: "بچرخانید یا برعکس کنید",
            body: "کلیپ را انتخاب کنید و دکمه چرخش 90° را بزنید تا درست شود. برای آینه کردن، برعکس افقی یا عمودی را بزنید، یا هر زاویه را در خانه چرخش بنویسید.",
          },
          {
            title: "بوم را برابر کنید و خروجی بگیرید",
            body: "اگر ویدیوی ایستاده حالا خوابیده شده، بوم را به 16:9 تغییر دهید (یا برعکس به 9:16). سپس «خروجی» را بزنید و MP4 یا WebM ذخیره کنید.",
          },
        ],
        features: [
          { icon: "rotate-cw", title: "چرخش 90° با یک کلیک", body: "هر بار که دکمه را می‌زنید، کلیپ یک چارم دور می‌چرخد: 90، 180 یا 270 درجه." },
          { icon: "flip-horizontal", title: "برعکس افقی و عمودی", body: "ویدیوی سلفی را آینه کنید تا نوشته درست خوانده شود، یا کلیپ را چپه کنید." },
          { icon: "sliders", title: "هر زاویه‌ای که بخواهید", body: "درجه دقیق را در خانه عددی بنویسید یا دستگیره را روی پیش‌نمایش بکشید تا تصویر کج راست شود." },
          { icon: "ratio", title: "بوم مناسب نتیجه", body: "16:9، 9:16، 1:1 یا 4:5 را انتخاب کنید تا ویدیوی چرخانده‌شده کل قاب را پر کند، نه این‌که میان نوارهای سیاه بماند." },
          { icon: "lock", title: "بدون آپلود، بدون واترمارک", body: "ویدیو در مرورگر شما خوانده و ذخیره می‌شود. چیزی به سرور فرستاده نمی‌شود و نشانی روی آن نمی‌خورد." },
        ],
        tips: [
          "ویدیوهای موبایل اکثراً به خاطر طرز گرفتن موبایل پهلو دیده می‌شوند. یک یا دو بار 90° بچرخانید و پیش از خروجی، پیش‌نمایش را ببینید.",
          "وقتی ویدیوی ایستاده را خوابیده می‌کنید، بوم را 16:9 بگذارید تا صفحه پر شود. برای TikTok یا Reels آن را 9:16 نگه دارید.",
          "چرخش آزاد (مثلاً 3°) کنج‌ها را خالی می‌گذارد. کلیپ را کمی بزرگ کنید، یا پس‌زمینه را نسخه تار ویدیو بگذارید.",
          "برعکس کردن نوشته داخل تصویر را هم برعکس می‌کند. کلیپ سلفی را فقط وقتی برعکس کنید که نوشته در آن چپه خوانده شود.",
        ],
        faqs: [
          { q: "آیا می‌توانم ویدیو را 90 درجه بچرخانم و ذخیره کنم؟", a: "بله. کلیپ را انتخاب کنید، یک بار دکمه 90° را بزنید و خروجی بگیرید. MP4 یا WebM ذخیره‌شده در هر پلیر درست پخش می‌شود." },
          { q: "چرا ویدیوی موبایلم پهلو پخش می‌شود و چطور آن را درست بچرخانم؟", a: "بعضی فایل‌ها چرخش را فقط به شکل یک یادداشت نگه می‌دارند که هر پلیر آن را نمی‌خواند. ویدیو را در AngCut باز کنید، آن قدر بچرخانید که در پیش‌نمایش درست شود، سپس فایل تازه خروجی بگیرید که چرخش در آن ثابت است." },
          { q: "آیا می‌توانم ویدیو را مثل آینه برعکس کنم؟", a: "بله. برعکس افقی چپ و راست را عوض می‌کند و برعکس عمودی آن را چپه می‌کند. یک کلیپ را هم می‌توانید بچرخانید و هم برعکس کنید." },
          { q: "آیا چرخاندن ویدیو کیفیت آن را کم می‌کند؟", a: "AngCut باید فایل تازه بسازد، پس کمی تغییر می‌آید. کیفیت بالا و همان رزولوشن اصلی را انتخاب کنید؛ در دیدن عادی فرقی نمی‌بینید." },
          { q: "آیا برای چرخاندن ویدیو محدودیت حجم وجود دارد؟", a: "AngCut هیچ محدودیتی نمی‌گذارد. محدودیت عملی حافظه دستگاه و جای خالی مرورگر شماست، پس فایل‌های طولانی 4K روی کمپیوتری با جای کافی بهتر کار می‌کند." },
          { q: "آیا می‌توانم ویدیو را در موبایل بچرخانم؟", a: "بله. AngCut روی موبایل و تبلت کار می‌کند. کلیپ را انتخاب کنید، زیر تایم‌لاین «ویرایش» را بزنید و دکمه‌های چرخاندن و برعکس کردن را به کار ببرید، بعد خروجی بگیرید." },
          { q: "آیا برای چرخاندن ویدیو به حساب نیاز است؟", a: "نه. ویرایشگر را باز کنید، ویدیو را بچرخانید و خروجی بگیرید. نه ثبت‌نام، نه واترمارک و نه محدودیت خروجی." },
        ],
      },
    },
  },
  {
    slug: "video-speed-changer",
    tool: "speed",
    icon: "gauge",
    updated: "2026-12-05",
    related: ["trim-video", "cut-video", "add-music-to-video", "mute-video", "video-to-gif"],
    copy: {
      en: {
        navTitle: "Change video speed",
        title: "Video Speed Changer: Speed Up or Slow Down Free",
        description:
          "Speed up or slow down a video from 0.1x to 16x, free and with no watermark. Make slow motion or time-lapse clips in your browser, no upload needed.",
        eyebrow: "Speed up and slow down video",
        h1: "Change video speed online, free",
        intro:
          "Turn a long clip into a quick time-lapse or slow down the moment that matters. Pick any speed from 0.1x to 16x and export without a watermark.",
        cta: "Change video speed",
        steps: [
          {
            title: "Add your video",
            body: "Drag the file into AngCut or click to pick it. It opens on the timeline with the speed control ready.",
          },
          {
            title: "Set the speed",
            body: "Select the clip and choose a speed: 2x or 4x to speed it up, 0.5x or 0.25x to slow it down, or type any value from 0.1x to 16x. The clip gets shorter or longer on the timeline.",
          },
          {
            title: "Preview and export",
            body: "Play it back to check the result, then click Export and save it as MP4 or WebM.",
          },
        ],
        features: [
          { icon: "gauge", title: "0.1x to 16x", body: "Slow a clip down to a tenth of its speed or make it up to 16 times faster." },
          { icon: "split", title: "Change one part only", body: "Split the clip at the start and end of the part you want, then set the speed on that piece alone." },
          { icon: "timer", title: "Timeline length updates", body: "The clip grows or shrinks on the timeline so you can see the new length right away." },
          { icon: "music", title: "Replace the sound", body: "Mute the clip and add your own music when the sped-up or slowed-down sound does not fit." },
          { icon: "shield", title: "Private and free", body: "No account, no watermark, no upload. The video never leaves your device." },
        ],
        tips: [
          "Sound speeds up and slows down with the video, so its pitch goes higher or lower. For big changes, mute the clip and add music instead.",
          "For slow motion, footage shot at 60 fps looks smoother at 0.5x than footage shot at 30 fps.",
          "For a time-lapse of a long recording, try 8x or 16x and trim the start and end first.",
          "To speed up only the boring middle, press S to split before and after it, then change the speed of that piece.",
        ],
        faqs: [
          { q: "How do I speed up a video without a watermark?", a: "Open the video in AngCut, select the clip, set 2x (or any speed up to 16x) and export. AngCut is free and never adds a watermark." },
          { q: "How do I slow down a video for slow motion?", a: "Set the clip speed below 1x, for example 0.5x or 0.25x. Smooth slow motion depends on the source: clips filmed at 60 fps hold up better than 30 fps clips." },
          { q: "Why does the sound change pitch when I change video speed?", a: "AngCut plays the audio faster or slower along with the picture, which raises or lowers the pitch. If you want normal-sounding audio, mute the clip and add a music track." },
          { q: "Can I change the speed of just one part of a video?", a: "Yes. Split the clip at the start and end of that part, select the middle piece and set its speed. The rest stays at normal speed." },
          { q: "Can I make a speed ramp or play the video in reverse?", a: "Yes. Pick a ramp preset (montage, hero, bullet, flash in or out) or draw your own speed curve, and press Reverse clip to play it backwards. Keep voice pitch stops the sound going high or low." },
          { q: "Does changing video speed reduce quality?", a: "The picture keeps its resolution. Very slow speeds repeat frames, so 0.1x can look choppy if the source has a low frame rate." },
          { q: "Is there a length limit for videos I speed up or slow down?", a: "AngCut sets no limit. Your device's memory and browser storage are the practical limit, and a computer handles long files best." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "د ویډیو سرعت بدل کړئ",
        title: "د ویډیو سرعت بدلول: ګړندۍ یا ورو یې کړئ، وړیا",
        description:
          "ویډیو له 0.1x تر 16x پورې ګړندۍ یا ورو کړئ، وړیا او پرته له واټرمارک. ورو حرکت یا ګړندي کلیپونه په براوزر کې جوړ کړئ، اپلوډ ته اړتیا نشته.",
        eyebrow: "ویډیو ګړندۍ او ورو کړئ",
        h1: "د ویډیو سرعت آنلاین بدل کړئ، وړیا",
        intro:
          "اوږد کلیپ په یوه لنډ او ګړندي کلیپ بدل کړئ، یا مهمه شېبه ورو کړئ. له 0.1x تر 16x پورې هر سرعت وټاکئ او پرته له واټرمارک یې ایکسپورټ کړئ.",
        cta: "د ویډیو سرعت بدل کړئ",
        steps: [
          {
            title: "خپله ویډیو راوړئ",
            body: "فایل AngCut ته راکش کړئ یا یې وټاکئ. ویډیو په تایم‌لاین کې پرانیستل کېږي او د سرعت کنټرول چمتو وي.",
          },
          {
            title: "سرعت وټاکئ",
            body: "کلیپ وټاکئ او سرعت یې وټاکئ: د ګړندي کولو لپاره 2x یا 4x، د ورو کولو لپاره 0.5x یا 0.25x، یا له 0.1x تر 16x هر شمېر ولیکئ. کلیپ په تایم‌لاین کې لنډ یا اوږد کېږي.",
          },
          {
            title: "وګورئ او ایکسپورټ کړئ",
            body: "ویډیو وچلوئ او پایله وګورئ، بیا «ایکسپورټ» کېکاږئ او MP4 یا WebM یې ثبت کړئ.",
          },
        ],
        features: [
          { icon: "gauge", title: "له 0.1x تر 16x", body: "کلیپ د خپل سرعت تر لسمې برخې ورو کړئ، یا تر 16 چنده ګړندی یې کړئ." },
          { icon: "split", title: "یوازې یوه برخه بدله کړئ", body: "کلیپ د هغې برخې په پیل او پای کې ووېشئ چې غواړئ، بیا یوازې د هغې ټوټې سرعت بدل کړئ." },
          { icon: "timer", title: "په تایم‌لاین کې نوې اوږدوالی", body: "کلیپ په تایم‌لاین کې اوږد یا لنډ کېږي، نو سمدستي یې نوې اوږدوالی وینئ." },
          { icon: "music", title: "غږ بدل کړئ", body: "که ګړندی یا ورو شوی غږ ښه نه ښکاري، کلیپ بې‌غږه کړئ او خپل موسیقي ورزیاته کړئ." },
          { icon: "shield", title: "خصوصي او وړیا", body: "نه حساب، نه واټرمارک، نه اپلوډ. ویډیو هېڅکله ستاسو له وسیلې نه وځي." },
        ],
        tips: [
          "غږ هم د ویډیو سره ګړندی یا ورو کېږي، نو یې اواز نری یا پیړ کېږي. د لوی بدلون لپاره کلیپ بې‌غږه کړئ او موسیقي ورزیاته کړئ.",
          "د ورو حرکت لپاره، هغه ویډیو چې په 60 fps اخیستل شوې وي په 0.5x کې تر 30 fps ویډیو ډېره نرمه ښکاري.",
          "د اوږدې ثبت شوې ویډیو د ګړندي لنډیز لپاره 8x یا 16x وازمویئ، او لومړی یې پیل او پای پرې کړئ.",
          "که یوازې ستړې کوونکې منځنۍ برخه ګړندۍ کوئ، د هغې مخکې او وروسته S کېکاږئ چې ووېشل شي، بیا د هغې ټوټې سرعت بدل کړئ.",
        ],
        faqs: [
          { q: "څنګه ویډیو پرته له واټرمارک ګړندۍ کړم؟", a: "ویډیو په AngCut کې پرانیزئ، کلیپ وټاکئ، 2x (یا تر 16x پورې هر سرعت) وټاکئ او ایکسپورټ یې کړئ. AngCut وړیا دی او هېڅکله واټرمارک نه اچوي." },
          { q: "د ورو حرکت لپاره ویډیو څنګه ورو کړم؟", a: "د کلیپ سرعت له 1x کم کړئ، لکه 0.5x یا 0.25x. نرم ورو حرکت په اصلي ویډیو پورې اړه لري: په 60 fps اخیستل شوې ویډیو تر 30 fps ښه ښکاري." },
          { q: "د ویډیو سرعت بدلولو سره غږ ولې نری یا پیړ کېږي؟", a: "AngCut غږ هم د انځور سره ګړندی یا ورو چلوي، چې له امله یې اواز بدلېږي. که عادي غږ غواړئ، کلیپ بې‌غږه کړئ او د موسیقۍ ټریک ورزیات کړئ." },
          { q: "ایا یوازې د ویډیو د یوې برخې سرعت بدلولی شم؟", a: "هو. کلیپ د هغې برخې په پیل او پای کې ووېشئ، منځنۍ ټوټه وټاکئ او سرعت یې بدل کړئ. پاتې برخه په عادي سرعت پاتې کېږي." },
          { q: "ایا د سرعت تدریجي بدلون یا شاته چلول (reverse) جوړولی شم؟", a: "هو. د سرعت یو چمتو بدلون (مونتاژ، اتل، ګولۍ، چټک ننوتل یا وتل) وټاکئ یا خپل منحني جوړ کړئ، او د شاته چلولو لپاره «کلیپ شاته وچلوئ» کېکاږئ. «د غږ لوړوالی وساتئ» غږ نه نری کوي او نه ډبل." },
          { q: "ایا د ویډیو سرعت بدلول یې کیفیت کموي؟", a: "انځور خپل ریزولوشن ساتي. ډېر ورو سرعتونه چوکاټونه تکراروي، نو 0.1x کېدای شي ټکان لرونکی ښکاره شي که اصلي ویډیو لږ fps ولري." },
          { q: "ایا د ګړندي یا ورو کولو لپاره د ویډیو اوږدوالي حد شته؟", a: "AngCut هېڅ حد نه ټاکي. د وسیلې حافظه او د براوزر ځای عملي حد دی، او کمپیوټر اوږده فایلونه تر ټولو ښه چلوي." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "تغییر سرعت ویدیو",
        title: "تغییر سرعت ویدیو: تند یا آهسته کنید، رایگان",
        description:
          "سرعت ویدیو را از 0.1x تا 16x تند یا آهسته کنید، رایگان و بدون واترمارک. حرکت آهسته یا کلیپ تند را در مرورگر بسازید، بدون نیاز به آپلود.",
        eyebrow: "تند و آهسته کردن ویدیو",
        h1: "سرعت ویدیو را آنلاین تغییر دهید، رایگان",
        intro:
          "یک کلیپ طولانی را به یک کلیپ کوتاه و تند تبدیل کنید یا لحظه مهم را آهسته کنید. هر سرعتی از 0.1x تا 16x را انتخاب کنید و بدون واترمارک خروجی بگیرید.",
        cta: "سرعت ویدیو را تغییر دهید",
        steps: [
          {
            title: "ویدیوی خود را بیاورید",
            body: "فایل را به AngCut بکشید یا انتخابش کنید. ویدیو روی تایم‌لاین باز می‌شود و کنترل سرعت آماده است.",
          },
          {
            title: "سرعت را تعیین کنید",
            body: "کلیپ را انتخاب کنید و سرعت بدهید: 2x یا 4x برای تند کردن، 0.5x یا 0.25x برای آهسته کردن، یا هر عدد از 0.1x تا 16x را بنویسید. کلیپ روی تایم‌لاین کوتاه یا دراز می‌شود.",
          },
          {
            title: "ببینید و خروجی بگیرید",
            body: "ویدیو را پخش کنید و نتیجه را ببینید، سپس «خروجی» را بزنید و MP4 یا WebM ذخیره کنید.",
          },
        ],
        features: [
          { icon: "gauge", title: "از 0.1x تا 16x", body: "کلیپ را تا یک دهم سرعتش آهسته کنید یا تا 16 برابر تند." },
          { icon: "split", title: "فقط یک بخش را تغییر دهید", body: "کلیپ را در آغاز و پایان بخشی که می‌خواهید جدا کنید، سپس فقط سرعت همان تکه را تغییر دهید." },
          { icon: "timer", title: "طول تازه روی تایم‌لاین", body: "کلیپ روی تایم‌لاین دراز یا کوتاه می‌شود تا طول تازه را فوراً ببینید." },
          { icon: "music", title: "صدا را عوض کنید", body: "اگر صدای تند یا آهسته‌شده مناسب نیست، کلیپ را بی‌صدا کنید و موسیقی خود را بیفزایید." },
          { icon: "shield", title: "خصوصی و رایگان", body: "نه حساب، نه واترمارک، نه آپلود. ویدیو هرگز از دستگاه شما بیرون نمی‌رود." },
        ],
        tips: [
          "صدا همراه ویدیو تند یا آهسته می‌شود، پس صدایش باریک یا کلفت می‌شود. برای تغییر زیاد، کلیپ را بی‌صدا کنید و موسیقی بیفزایید.",
          "برای حرکت آهسته، ویدیویی که با 60 fps گرفته شده در 0.5x نرم‌تر از ویدیوی 30 fps دیده می‌شود.",
          "برای خلاصه تند یک ضبط طولانی، 8x یا 16x را امتحان کنید و اول آغاز و پایان را کوتاه کنید.",
          "اگر فقط بخش میانی خسته‌کننده را تند می‌کنید، پیش و پس از آن S را بزنید تا جدا شود، سپس سرعت همان تکه را تغییر دهید.",
        ],
        faqs: [
          { q: "چطور ویدیو را بدون واترمارک تند کنم؟", a: "ویدیو را در AngCut باز کنید، کلیپ را انتخاب کنید، 2x (یا هر سرعت تا 16x) بدهید و خروجی بگیرید. AngCut رایگان است و هرگز واترمارک نمی‌گذارد." },
          { q: "چطور ویدیو را برای حرکت آهسته کند کنم؟", a: "سرعت کلیپ را کمتر از 1x بگذارید، مثلاً 0.5x یا 0.25x. نرمی حرکت آهسته به ویدیوی اصلی بستگی دارد: ویدیوی 60 fps از 30 fps بهتر است." },
          { q: "چرا با تغییر سرعت ویدیو صدا باریک یا کلفت می‌شود؟", a: "AngCut صدا را همراه تصویر تند یا آهسته پخش می‌کند و به همین خاطر صدا تغییر می‌کند. اگر صدای عادی می‌خواهید، کلیپ را بی‌صدا کنید و یک ترک موسیقی بیفزایید." },
          { q: "آیا می‌توانم سرعت فقط یک بخش ویدیو را تغییر دهم؟", a: "بله. کلیپ را در آغاز و پایان آن بخش جدا کنید، تکه میانی را انتخاب کنید و سرعتش را تغییر دهید. باقی ویدیو با سرعت عادی می‌ماند." },
          { q: "آیا می‌توانم سرعت تدریجی بسازم یا ویدیو را برعکس (reverse) پخش کنم؟", a: "بله. یکی از حالت‌های آماده (مونتاژ، قهرمان، گلوله، ورود یا خروج سریع) را بزنید یا منحنی سرعت خود را بکشید، و برای پخش برعکس «برعکس کردن کلیپ» را بزنید. «نگه‌داشتن زیر و بمی صدا» نمی‌گذارد صدا زیر یا بم شود." },
          { q: "آیا تغییر سرعت ویدیو کیفیت را کم می‌کند؟", a: "تصویر رزولوشن خود را نگه می‌دارد. سرعت‌های خیلی آهسته فریم‌ها را تکرار می‌کنند، پس 0.1x با ویدیوی کم‌فریم ممکن است تکان‌دار دیده شود." },
          { q: "آیا برای تند یا آهسته کردن ویدیو محدودیت طول وجود دارد؟", a: "AngCut محدودیتی نمی‌گذارد. حافظه دستگاه و جای مرورگر محدودیت عملی است و کمپیوتر فایل‌های طولانی را بهتر اجرا می‌کند." },
        ],
      },
    },
  },
  {
    slug: "mute-video",
    tool: "mute",
    icon: "volume-x",
    updated: "2026-12-06",
    related: ["video-volume-booster", "add-music-to-video", "video-to-mp3", "trim-video", "compress-video", "video-speed-changer"],
    copy: {
      en: {
        navTitle: "Mute video",
        title: "Mute Video Online Free: Remove Audio from Video",
        description:
          "Remove audio from a video for free. Mute the whole clip or just one part, then export a silent MP4 with no watermark. Your file is never uploaded.",
        eyebrow: "Remove sound from video",
        h1: "Mute a video and remove the audio, free",
        intro:
          "Take out background noise, chatter or music you cannot use. AngCut mutes the clip in your browser and saves a silent video with no watermark.",
        cta: "Mute a video",
        steps: [
          {
            title: "Add your video",
            body: "Drag the file into AngCut or click to pick it. The clip's sound is muted as soon as it opens in this mode.",
          },
          {
            title: "Choose what to silence",
            body: "Keep the whole clip muted, or split it with S and unmute the parts you want to keep. You can also detach the audio and delete it, or mute the whole track.",
          },
          {
            title: "Export a silent video",
            body: "Click Export and save it as MP4 or WebM. The new file has no sound in the muted parts.",
          },
        ],
        features: [
          { icon: "volume-x", title: "Mute in one click", body: "Silence a clip's sound with the mute button. The picture is not touched." },
          { icon: "audio-lines", title: "Detach and delete audio", body: "Pull the sound off the video as its own clip, then delete it, move it or trim it." },
          { icon: "split", title: "Mute only a part", body: "Split the clip around a cough or a bad word and mute just that piece." },
          { icon: "music", title: "Replace it with music", body: "Add an MP3 or another audio file on its own track and set its volume from 0 to 400%." },
          { icon: "lock", title: "Stays on your device", body: "No upload, no account and no watermark. The video is processed in your browser." },
        ],
        tips: [
          "To keep the voice quieter instead of silent, lower the clip's volume rather than muting it.",
          "Detaching the audio lets you keep part of it: delete the noisy part and leave the rest.",
          "If you want the sound as a separate file before you remove it, export it as MP3 first.",
          "Add a short fade in and fade out to any music you put in its place so it does not start or stop suddenly.",
        ],
        faqs: [
          { q: "How do I remove audio from a video for free?", a: "Open the video in AngCut. The clip is muted for you in this mode. Click Export and save an MP4 or WebM with no sound and no watermark." },
          { q: "Can I mute just one part of a video?", a: "Yes. Press S to split the clip before and after the part you want silent, then mute only that piece. The rest keeps its sound." },
          { q: "Does muting a video change the picture quality?", a: "The picture is encoded again when you export. Choose the high quality setting and the same resolution as the original to keep it looking the same." },
          { q: "Can I remove the sound and add my own music to the video?", a: "Yes. After muting, import an audio file (MP3, WAV, M4A, AAC, OGG or FLAC), drop it on an audio track, and set its volume and fades." },
          { q: "Is my video uploaded when I mute it?", a: "No. AngCut reads and exports the file inside your browser. A copy stays in your browser's private storage so you can reopen the project, and deleting the project removes it." },
          { q: "Can I mute a video on my phone?", a: "Yes. AngCut works on phones and tablets. The clip's sound is muted for you; press Export to save the silent video." },
          { q: "Is there a file size limit for muting a video?", a: "AngCut sets none. How big a file you can open depends on your device's memory and free browser storage." },
        ],
      },
      // Needs native review before launch.
      ps: {
        navTitle: "ویډیو بې‌غږه کړئ",
        title: "ویډیو آنلاین بې‌غږه کړئ: غږ لرې کړئ، وړیا",
        description:
          "د ویډیو غږ وړیا لرې کړئ. ټول کلیپ یا یوازې یوه برخه یې بې‌غږه کړئ، بیا بې‌غږه MP4 پرته له واټرمارک ایکسپورټ کړئ. ستاسو فایل هېڅکله نه اپلوډېږي.",
        eyebrow: "د ویډیو غږ لرې کول",
        h1: "ویډیو بې‌غږه کړئ او غږ یې لرې کړئ، وړیا",
        intro:
          "د شالید شور، خبرې یا هغه موسیقي لرې کړئ چې نه یې کاروئ. AngCut کلیپ ستاسو په براوزر کې بې‌غږه کوي او بې‌غږه ویډیو پرته له واټرمارک ثبتوي.",
        cta: "ویډیو بې‌غږه کړئ",
        steps: [
          {
            title: "خپله ویډیو راوړئ",
            body: "فایل AngCut ته راکش کړئ یا یې وټاکئ. په دې حالت کې د کلیپ غږ د پرانیستلو سره سم بند کېږي.",
          },
          {
            title: "وټاکئ چې کومه برخه بې‌غږه شي",
            body: "ټول کلیپ بې‌غږه پرېږدئ، یا یې په S ووېشئ او د هغو برخو غږ بېرته چالان کړئ چې غواړئ. همدارنګه غږ جلا کولی او ړنګولی شئ، یا ټول ټریک بې‌غږه کولی شئ.",
          },
          {
            title: "بې‌غږه ویډیو ایکسپورټ کړئ",
            body: "«ایکسپورټ» کېکاږئ او MP4 یا WebM یې ثبت کړئ. په نوي فایل کې بې‌غږه شوې برخې غږ نه لري.",
          },
        ],
        features: [
          { icon: "volume-x", title: "په یوه کلیک بې‌غږه کول", body: "د بې‌غږه کولو په تڼۍ د کلیپ غږ بند کړئ. انځور ته لاس نه وړل کېږي." },
          { icon: "audio-lines", title: "غږ جلا او ړنګ کړئ", body: "غږ له ویډیو څخه د جلا کلیپ په توګه جلا کړئ، بیا یې ړنګ، ځای یې بدل یا لنډ یې کړئ." },
          { icon: "split", title: "یوازې یوه برخه بې‌غږه کړئ", body: "کلیپ د ټوخي یا ناوړه خبرې شاوخوا ووېشئ او یوازې همغه ټوټه بې‌غږه کړئ." },
          { icon: "music", title: "پر ځای یې موسیقي واچوئ", body: "MP3 یا بل غږیز فایل په جلا ټریک کې ورزیات کړئ او غږ یې له 0 تر 400% پورې برابر کړئ." },
          { icon: "lock", title: "ستاسو په وسیله پاتې کېږي", body: "نه اپلوډ، نه حساب او نه واټرمارک. ویډیو ستاسو په براوزر کې کار کېږي." },
        ],
        tips: [
          "که غواړئ غږ ټیټ شي خو بشپړ بند نه شي، د بې‌غږه کولو پر ځای د کلیپ غږ کم کړئ.",
          "د غږ جلا کول دا اجازه درکوي چې یوه برخه یې وساتئ: شور لرونکې برخه ړنګه کړئ او پاتې یې پرېږدئ.",
          "که له لرې کولو مخکې غږ د جلا فایل په توګه غواړئ، لومړی یې MP3 ایکسپورټ کړئ.",
          "هغه موسیقۍ ته چې پر ځای یې اچوئ لنډ ورو پیل او ورو پای ورکړئ، څو ناڅاپه پیل یا بنده نه شي.",
        ],
        faqs: [
          { q: "د ویډیو غږ څنګه وړیا لرې کړم؟", a: "ویډیو په AngCut کې پرانیزئ. په دې حالت کې کلیپ پخپله بې‌غږه کېږي. «ایکسپورټ» کېکاږئ او MP4 یا WebM پرته له غږ او واټرمارک ثبت کړئ." },
          { q: "ایا یوازې د ویډیو یوه برخه بې‌غږه کولی شم؟", a: "هو. د هغې برخې مخکې او وروسته S کېکاږئ چې کلیپ ووېشل شي، بیا یوازې همغه ټوټه بې‌غږه کړئ. پاتې برخه خپل غږ ساتي." },
          { q: "ایا د ویډیو بې‌غږه کول د انځور کیفیت بدلوي؟", a: "د ایکسپورټ پر مهال انځور بیا کوډ کېږي. لوړ کیفیت او د اصلي ویډیو په اندازه ریزولوشن وټاکئ، څو هماغسې ښکاره شي." },
          { q: "ایا د ویډیو غږ لرې کولی او خپل موسیقي ورزیاتولی شم؟", a: "هو. له بې‌غږه کولو وروسته یو غږیز فایل (MP3، WAV، M4A، AAC، OGG یا FLAC) راوړئ، په غږیز ټریک یې کېږدئ او غږ او ورو پیل/پای یې برابر کړئ." },
          { q: "ایا زما ویډیو د بې‌غږه کولو پر مهال اپلوډ کېږي؟", a: "نه. AngCut فایل ستاسو په براوزر کې لولي او ایکسپورټ کوي. یوه کاپي یې د براوزر په خصوصي ځای کې ساتل کېږي څو پروژه بیا پرانیستلی شئ، او د پروژې په ړنګولو سره هغه هم ړنګېږي." },
          { q: "ایا په موبایل کې ویډیو بې‌غږه کولی شم؟", a: "هو. AngCut په موبایل او ټابلېټ کار کوي. د کلیپ غږ درته بند کېږي؛ بې غږه ویډیو خوندي کولو لپاره اېکسپورټ ووهئ." },
          { q: "ایا د ویډیو بې‌غږه کولو لپاره د فایل اندازې حد شته؟", a: "AngCut هېڅ حد نه ټاکي. دا چې څومره لوی فایل پرانیستلی شئ، ستاسو د وسیلې په حافظې او د براوزر په خالي ځای پورې اړه لري." },
        ],
      },
      // Needs native review before launch.
      fa: {
        navTitle: "بی‌صدا کردن ویدیو",
        title: "بی‌صدا کردن ویدیو آنلاین: حذف صدا، رایگان",
        description:
          "صدای ویدیو را رایگان حذف کنید. کل کلیپ یا فقط یک بخش را بی‌صدا کنید، سپس MP4 بی‌صدا را بدون واترمارک خروجی بگیرید. فایل شما هرگز آپلود نمی‌شود.",
        eyebrow: "حذف صدای ویدیو",
        h1: "ویدیو را بی‌صدا کنید و صدا را حذف کنید، رایگان",
        intro:
          "شور پس‌زمینه، گپ‌ها یا موسیقی‌ای را که به کارتان نمی‌آید بردارید. AngCut کلیپ را در مرورگر شما بی‌صدا می‌کند و ویدیوی بی‌صدا را بدون واترمارک ذخیره می‌کند.",
        cta: "ویدیو را بی‌صدا کنید",
        steps: [
          {
            title: "ویدیوی خود را بیاورید",
            body: "فایل را به AngCut بکشید یا انتخابش کنید. در این حالت صدای کلیپ همین که باز شود قطع می‌شود.",
          },
          {
            title: "انتخاب کنید چه بخشی بی‌صدا شود",
            body: "کل کلیپ را بی‌صدا بگذارید، یا با S جدا کنید و صدای بخش‌هایی را که می‌خواهید دوباره روشن کنید. همچنین می‌توانید صدا را جدا و حذف کنید، یا کل ترک را بی‌صدا کنید.",
          },
          {
            title: "ویدیوی بی‌صدا خروجی بگیرید",
            body: "«خروجی» را بزنید و MP4 یا WebM ذخیره کنید. بخش‌های بی‌صدا در فایل تازه صدا ندارند.",
          },
        ],
        features: [
          { icon: "volume-x", title: "بی‌صدا با یک کلیک", body: "با دکمه بی‌صدا، صدای کلیپ را قطع کنید. به تصویر دست زده نمی‌شود." },
          { icon: "audio-lines", title: "جدا و حذف کردن صدا", body: "صدا را به شکل یک کلیپ جدا از ویدیو بیرون بکشید، سپس حذف، جابه‌جا یا کوتاهش کنید." },
          { icon: "split", title: "فقط یک بخش را بی‌صدا کنید", body: "کلیپ را دور یک سرفه یا یک حرف بد جدا کنید و فقط همان تکه را بی‌صدا کنید." },
          { icon: "music", title: "به جایش موسیقی بگذارید", body: "MP3 یا فایل صوتی دیگر را روی ترک جدا بیفزایید و صدایش را از 0 تا 400% تنظیم کنید." },
          { icon: "lock", title: "روی دستگاه شما می‌ماند", body: "نه آپلود، نه حساب و نه واترمارک. ویدیو در مرورگر شما پردازش می‌شود." },
        ],
        tips: [
          "اگر می‌خواهید صدا آهسته شود نه کاملاً قطع، به جای بی‌صدا کردن، صدای کلیپ را کم کنید.",
          "جدا کردن صدا به شما اجازه می‌دهد بخشی از آن را نگه دارید: بخش پرشور را حذف کنید و باقی را بگذارید.",
          "اگر پیش از حذف، صدا را به شکل فایل جدا می‌خواهید، اول آن را MP3 خروجی بگیرید.",
          "به موسیقی‌ای که جایگزین می‌کنید شروع و پایان آهسته کوتاه بدهید تا ناگهانی شروع یا قطع نشود.",
        ],
        faqs: [
          { q: "چطور صدای ویدیو را رایگان حذف کنم؟", a: "ویدیو را در AngCut باز کنید. در این حالت کلیپ خودش بی‌صدا می‌شود. «خروجی» را بزنید و MP4 یا WebM را بدون صدا و بدون واترمارک ذخیره کنید." },
          { q: "آیا می‌توانم فقط یک بخش ویدیو را بی‌صدا کنم؟", a: "بله. پیش و پس از آن بخش S را بزنید تا کلیپ جدا شود، سپس فقط همان تکه را بی‌صدا کنید. باقی ویدیو صدایش را نگه می‌دارد." },
          { q: "آیا بی‌صدا کردن ویدیو کیفیت تصویر را تغییر می‌دهد؟", a: "تصویر هنگام خروجی دوباره کدگذاری می‌شود. کیفیت بالا و همان رزولوشن اصلی را انتخاب کنید تا همان‌طور دیده شود." },
          { q: "آیا می‌توانم صدای ویدیو را حذف کنم و موسیقی خودم را بگذارم؟", a: "بله. پس از بی‌صدا کردن، یک فایل صوتی (MP3، WAV، M4A، AAC، OGG یا FLAC) بیاورید، روی ترک صدا بگذارید و صدا و شروع و پایان آهسته‌اش را تنظیم کنید." },
          { q: "آیا ویدیوی من هنگام بی‌صدا کردن آپلود می‌شود؟", a: "نه. AngCut فایل را داخل مرورگر شما می‌خواند و خروجی می‌گیرد. یک نسخه در حافظه خصوصی مرورگر می‌ماند تا پروژه را دوباره باز کنید، و با حذف پروژه آن هم حذف می‌شود." },
          { q: "آیا می‌توانم ویدیو را در موبایل بی‌صدا کنم؟", a: "بله. AngCut روی موبایل و تبلت کار می‌کند. صدای کلیپ برایتان قطع می‌شود؛ برای ذخیره ویدیوی بی‌صدا خروجی را بزنید." },
          { q: "آیا برای بی‌صدا کردن ویدیو محدودیت حجم فایل وجود دارد؟", a: "AngCut محدودیتی نمی‌گذارد. این‌که چه فایل بزرگی را باز کرده می‌توانید، به حافظه دستگاه و جای خالی مرورگر شما بستگی دارد." },
        ],
      },
    },
  },
];

/** Phase 1 pages first (by search volume), then Phase 2, then Phase 3. */
export const TASK_PAGES: TaskPage[] = [...PHASE1_PAGES, ...PHASE2_PAGES_A, ...PHASE2_PAGES_B, ...PHASE3_PAGES, ...PHASE4_PAGES];
export const TASK_SLUGS: string[] = TASK_PAGES.map((p) => p.slug);

export function getTaskPage(slug: string): TaskPage | undefined {
  return TASK_PAGES.find((p) => p.slug === slug);
}
