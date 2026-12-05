/**
 * Template pages: /templates and /templates/<slug>. Each opens a new project with the template
 * (/editor?tool=templates&template=<id>). Checked by scripts/check-content.mjs. Relative imports only.
 */
import type { Faq, Locale } from "./types.ts";

export type TemplateCopy = {
  navTitle: string;
  /** SEO title without " | AngCut", at most 51 characters. */
  title: string;
  /** 110-165 characters, unique. */
  description: string;
  h1: string;
  intro: string;
  cta: string;
  /** 3 short uses: "YouTube channel intros". */
  uses: [string, string, string];
  faqs: Faq[];
};

export type TemplatePageData = {
  slug: string;
  /** Template id in the editor (src/engine/templates.ts). */
  template: "intro" | "outro" | "title-card" | "lower-third" | "quote" | "product-promo" | "slideshow" | "podcast-clip";
  ratio: string;
  updated: string;
  copy: Record<Locale, TemplateCopy>;
};

export type TemplatesIndexCopy = { title: string; description: string; h1: string; intro: string };

export const TEMPLATES_INDEX: Record<Locale, TemplatesIndexCopy> = {
  en: {
    title: "Free Video Templates: Intros, Promos and More",
    description: "Free video templates for intros, outros, lower thirds, quotes, product promos, slideshows and podcast clips. Edit the words and export with no watermark.",
    h1: "Free video templates",
    intro: "Start a video from a template: titles, shapes and motion are ready, and you change the words, colours and timing. Everything runs in your browser.",
  },
  ps: {
    title: "د ویډیو وړیا کينډۍ: پیل، معرفي او نور",
    description: "د پیل، پای، د نوم پټۍ، وینا، د محصول معرفي، د انځورونو ننداره او پوډکاسټ کلیپ لپاره د ویډیو وړیا کينډۍ. کلمې بدلې کړئ او بې واټرمارکه یې اېکسپورټ کړئ.",
    h1: "د ویډیو وړیا کينډۍ",
    intro: "ویډیو له کينډۍ پیل کړئ: سرلیکونه، بڼې او حرکت چمتو دي، او تاسو کلمې، رنګونه او وخت بدلوئ. هر څه ستاسو په براوزر کې چلېږي.",
  },
  fa: {
    title: "قالب‌های رایگان ویدیو: آغاز، معرفی و بیشتر",
    description: "قالب‌های رایگان ویدیو برای آغاز، پایان، نوار نام، نقل قول، معرفی محصول، نمایش عکس و کلیپ پادکست. واژه‌ها را عوض کنید و بدون واترمارک خروجی بگیرید.",
    h1: "قالب‌های رایگان ویدیو",
    intro: "ویدیو را با یک قالب شروع کنید: عنوان، شکل و حرکت آماده است و شما واژه، رنگ و زمان را تغییر می‌دهید. همه چیز در مرورگر شما اجرا می‌شود.",
  },
};

export const TEMPLATE_PAGES: TemplatePageData[] = [
  {
    slug: "intro",
    template: "intro",
    ratio: "16:9",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Intro template",
        title: "Free Video Intro Template, Edit Online",
        description: "A free intro template for YouTube and other videos: a big title that pops in and a subtitle that appears word by word. Change the words and export.",
        h1: "Video intro template",
        intro: "A dark title card with a title that pops in, an accent line and a subtitle that appears word by word. Put it before your first clip.",
        cta: "Use the intro template",
        uses: ["YouTube channel intros", "Course and lesson openers", "Event and wedding videos"],
        faqs: [
          { q: "How long is the intro template?", a: "4 seconds. Drag the clips' edges on the timeline to make it longer or shorter." },
          { q: "Can I change the font and colours of the intro?", a: "Yes. Select the title or the background and change the font, size and colours on the right." },
          { q: "Can I add my logo to the intro?", a: "Yes. Add your logo image and drag it onto a track above the intro." },
        ],
      },
      ps: {
        navTitle: "د پیل کينډۍ",
        title: "د ویډیو د پیل وړیا کينډۍ، آنلاین سمون",
        description: "د YouTube او نورو ویډیوګانو لپاره د پیل وړیا کينډۍ: لوی سرلیک چې په ټوپ راښکاري او فرعي سرلیک چې کلمه په کلمه راځي. کلمې بدلې او اېکسپورټ یې کړئ.",
        h1: "د ویډیو د پیل کينډۍ",
        intro: "تیاره سرلیک کارت چې سرلیک یې په ټوپ راښکاري، یوه رنګینه کرښه او فرعي سرلیک چې کلمه په کلمه راځي. د لومړي کلیپ مخکې یې کېږدئ.",
        cta: "د پیل کينډۍ وکاروئ",
        uses: ["د YouTube چینل پیل", "د کورس او درس پیل", "د غونډو او ودونو ویډیوګانې"],
        faqs: [
          { q: "د پیل کينډۍ څومره اوږده ده؟", a: "۴ ثانیې. د کلیپونو څنډې په ټایملاین کې راکاږئ چې اوږده یا لنډه یې کړئ." },
          { q: "ایا د پیل فونټ او رنګونه بدلولی شم؟", a: "هو. سرلیک یا شالید وټاکئ او فونټ، اندازه او رنګونه په ښي لور کې بدل کړئ." },
          { q: "ایا پیل ته خپل لوګو ورزیاتولی شم؟", a: "هو. د لوګو انځور ورزیات کړئ او د پیل پر سر ټریک ته یې راکاږئ." },
        ],
      },
      fa: {
        navTitle: "قالب آغاز",
        title: "قالب رایگان آغاز ویدیو، ویرایش آنلاین",
        description: "قالب رایگان آغاز برای YouTube و ویدیوهای دیگر: عنوان بزرگی که با پرش می‌آید و زیرعنوانی که واژه به واژه ظاهر می‌شود. واژه‌ها را عوض کنید و خروجی بگیرید.",
        h1: "قالب آغاز ویدیو",
        intro: "یک کارت عنوان تیره با عنوانی که با پرش می‌آید، یک خط رنگی و زیرعنوانی که واژه به واژه ظاهر می‌شود. آن را پیش از کلیپ اول بگذارید.",
        cta: "استفاده از قالب آغاز",
        uses: ["آغاز چینل YouTube", "شروع کورس و درس", "ویدیوهای مراسم و عروسی"],
        faqs: [
          { q: "قالب آغاز چقدر طول دارد؟", a: "۴ ثانیه. لبه کلیپ‌ها را روی تایم‌لاین بکشید تا بلندتر یا کوتاه‌ترش کنید." },
          { q: "آیا می‌توانم فونت و رنگ‌های آغاز را عوض کنم؟", a: "بله. عنوان یا پس‌زمینه را انتخاب کنید و فونت، اندازه و رنگ‌ها را در سمت راست تغییر دهید." },
          { q: "آیا می‌توانم لوگوی خود را به آغاز بیفزایم؟", a: "بله. عکس لوگو را اضافه کنید و روی تراکی بالای آغاز بکشید." },
        ],
      },
    },
  },
  {
    slug: "outro",
    template: "outro",
    ratio: "16:9",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Outro template",
        title: "Free Video Outro Template with Subscribe",
        description: "A free outro template with a thank-you title, a pulsing subscribe sticker and a closing line. Put it at the end of your video and change the words.",
        h1: "Video outro template",
        intro: "End your video with a thank-you title, a subscribe sticker that pulses and a short closing line on a dark card.",
        cta: "Use the outro template",
        uses: ["YouTube end screens", "Thank-you cards", "Calls to follow or subscribe"],
        faqs: [
          { q: "Does the outro work with YouTube end screens?", a: "Yes. It is 6 seconds; YouTube end screens can cover the last 5 to 20 seconds, so lengthen it if you add end-screen elements." },
          { q: "Can I change the subscribe sticker?", a: "Yes. Select it to change its words and colour, or pick another sticker such as Follow." },
          { q: "Can I put a video behind the outro?", a: "Yes. Delete the dark background clip and the outro sits over your video." },
        ],
      },
      ps: {
        navTitle: "د پای کينډۍ",
        title: "د ویډیو د پای وړیا کينډۍ له ګډون سره",
        description: "د پای وړیا کينډۍ له مننې سرلیک، د ګډون درزېدونکي سټیکر او وروستۍ کرښې سره. د خپلې ویډیو په پای کې یې کېږدئ او کلمې یې بدلې کړئ.",
        h1: "د ویډیو د پای کينډۍ",
        intro: "خپله ویډیو د مننې په سرلیک، د ګډون په درزېدونکي سټیکر او پر تیاره کارت د لنډې وروستۍ کرښې سره پای ته ورسوئ.",
        cta: "د پای کينډۍ وکاروئ",
        uses: ["د YouTube پای پرده", "د مننې کارتونه", "د تعقیب یا ګډون بلنه"],
        faqs: [
          { q: "ایا د پای کينډۍ د YouTube د پای پردې سره کار کوي؟", a: "هو. ۶ ثانیې ده؛ د YouTube د پای پرده وروستۍ ۵ تر ۲۰ ثانیې نیولی شي، نو که د پای پردې توکي ورزیاتوئ اوږده یې کړئ." },
          { q: "ایا د ګډون سټیکر بدلولی شم؟", a: "هو. ویې ټاکئ چې کلمې او رنګ یې بدل کړئ، یا بل سټیکر لکه تعقیب وټاکئ." },
          { q: "ایا د پای شاته ویډیو ایښودلی شم؟", a: "هو. تیاره شالید کلیپ ړنګ کړئ او پای ستاسو د ویډیو پر سر کېږي." },
        ],
      },
      fa: {
        navTitle: "قالب پایان",
        title: "قالب رایگان پایان ویدیو با دکمه عضویت",
        description: "قالب رایگان پایان با عنوان تشکر، استیکر عضویت تپنده و یک خط پایانی. آن را در پایان ویدیوی خود بگذارید و واژه‌ها را تغییر دهید.",
        h1: "قالب پایان ویدیو",
        intro: "ویدیو را با عنوان تشکر، استیکر عضویتی که می‌تپد و یک خط کوتاه پایانی روی کارت تیره تمام کنید.",
        cta: "استفاده از قالب پایان",
        uses: ["صفحه پایانی YouTube", "کارت تشکر", "دعوت به دنبال کردن یا عضویت"],
        faqs: [
          { q: "آیا قالب پایان با صفحه پایانی YouTube کار می‌کند؟", a: "بله. ۶ ثانیه است؛ صفحه پایانی YouTube می‌تواند ۵ تا ۲۰ ثانیه آخر را بپوشاند، پس اگر عناصر صفحه پایانی می‌گذارید بلندترش کنید." },
          { q: "آیا می‌توانم استیکر عضویت را عوض کنم؟", a: "بله. انتخابش کنید تا واژه و رنگش را تغییر دهید، یا استیکر دیگری مانند «دنبال کنید» بزنید." },
          { q: "آیا می‌توانم پشت قالب پایان ویدیو بگذارم؟", a: "بله. کلیپ پس‌زمینه تیره را حذف کنید تا پایان روی ویدیوی شما بنشیند." },
        ],
      },
    },
  },
  {
    slug: "title-card",
    template: "title-card",
    ratio: "16:9",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Title card template",
        title: "Title Card Template, Typewriter Text",
        description: "A free title card template with typewriter text and an accent line, for chapters, scenes and sections. Change the words, font and timing in your browser.",
        h1: "Title card template",
        intro: "A serif title that types itself out, with an accent line underneath. Use it between parts of a longer video.",
        cta: "Use the title card template",
        uses: ["Chapter titles", "Scene and location cards", "Section breaks in tutorials"],
        faqs: [
          { q: "Can I change how fast the title types?", a: "Yes. Select the title and change the In duration of the Typewriter animation on the right." },
          { q: "Can the title card sit over my video?", a: "Yes. It has no background, so it shows over whatever is on the tracks below." },
          { q: "Can I use a different typing effect?", a: "Yes. Pick Word by word or Letter by letter in the text animation settings." },
        ],
      },
      ps: {
        navTitle: "د سرلیک کارت کينډۍ",
        title: "د سرلیک کارت کينډۍ، ټایپ کېدونکی متن",
        description: "د سرلیک کارت وړیا کينډۍ له ټایپ کېدونکي متن او رنګینې کرښې سره، د څپرکو، صحنو او برخو لپاره. کلمې، فونټ او وخت په خپل براوزر کې بدل کړئ.",
        h1: "د سرلیک کارت کينډۍ",
        intro: "یو سرلیک چې پخپله ټایپ کېږي، لاندې یې رنګینه کرښه. د اوږدې ویډیو د برخو تر منځ یې وکاروئ.",
        cta: "د سرلیک کارت کينډۍ وکاروئ",
        uses: ["د څپرکو سرلیکونه", "د صحنې او ځای کارتونه", "په لارښوونو کې د برخو جلا کول"],
        faqs: [
          { q: "ایا د سرلیک د ټایپ کېدو چټکتیا بدلولی شم؟", a: "هو. سرلیک وټاکئ او په ښي لور کې د ټایپ ماشین حرکت د ننوتو موده بدله کړئ." },
          { q: "ایا د سرلیک کارت زما د ویډیو پر سر کېدای شي؟", a: "هو. شالید نه لري، نو د لاندې ټریکونو پر سر ښکاري." },
          { q: "ایا بل ډول ټایپ اغېز کارولی شم؟", a: "هو. د متن د حرکت په تنظیماتو کې کلمه په کلمه یا توری په توری وټاکئ." },
        ],
      },
      fa: {
        navTitle: "قالب کارت عنوان",
        title: "قالب کارت عنوان با متن تایپ‌شونده",
        description: "قالب رایگان کارت عنوان با متن تایپ‌شونده و یک خط رنگی، برای فصل‌ها، صحنه‌ها و بخش‌ها. واژه، فونت و زمان را در مرورگر خود تغییر دهید.",
        h1: "قالب کارت عنوان",
        intro: "عنوانی که خودش تایپ می‌شود، با یک خط رنگی زیرش. آن را میان بخش‌های یک ویدیوی طولانی بگذارید.",
        cta: "استفاده از قالب کارت عنوان",
        uses: ["عنوان فصل‌ها", "کارت صحنه و مکان", "جداکننده بخش‌ها در آموزش"],
        faqs: [
          { q: "آیا می‌توانم سرعت تایپ عنوان را تغییر دهم؟", a: "بله. عنوان را انتخاب کنید و در سمت راست مدت ورود انیمیشن ماشین تحریر را تغییر دهید." },
          { q: "آیا کارت عنوان می‌تواند روی ویدیوی من باشد؟", a: "بله. پس‌زمینه ندارد، پس روی هرچه در تراک‌های زیرین است دیده می‌شود." },
          { q: "آیا می‌توانم جلوه تایپ دیگری بزنم؟", a: "بله. در تنظیمات انیمیشن متن «واژه به واژه» یا «حرف به حرف» را بزنید." },
        ],
      },
    },
  },
  {
    slug: "lower-third",
    template: "lower-third",
    ratio: "16:9",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Lower third template",
        title: "Free Lower Third Template for Videos",
        description: "A free lower third template: a coloured bar with a name and a role that slide in at the bottom of the frame. For interviews, talks and vlogs.",
        h1: "Lower third template",
        intro: "Show who is speaking with a bar that slides in, a name and a role underneath, then slides away again.",
        cta: "Use the lower third template",
        uses: ["Interview names", "Speaker titles at talks", "Locations in travel videos"],
        faqs: [
          { q: "Where does the lower third appear?", a: "At the bottom left of the frame. Select the group and drag it on the preview to move it." },
          { q: "How long does the lower third stay on screen?", a: "5 seconds. Drag the clips' edges to change it; the slide-out plays at the end." },
          { q: "Can I use the lower third on a vertical video?", a: "Yes. Move it up out of the bottom safe area so app buttons don't cover it." },
        ],
      },
      ps: {
        navTitle: "د نوم پټۍ کينډۍ",
        title: "د ویډیو لپاره د نوم پټۍ وړیا کينډۍ",
        description: "د نوم پټۍ وړیا کينډۍ: رنګینه پټۍ له نوم او دندې سره چې د چوکاټ په لاندې برخه کې ښوییږي. د مرکو، ویناوو او ولاګونو لپاره.",
        h1: "د نوم پټۍ کينډۍ",
        intro: "وښایئ چې څوک خبرې کوي: یوه پټۍ چې ښوییږي، نوم او لاندې یې دنده، بیا بېرته ښوییږي.",
        cta: "د نوم پټۍ کينډۍ وکاروئ",
        uses: ["په مرکو کې نومونه", "په ویناوو کې د ویناوال سرلیک", "په سفري ویډیوګانو کې ځایونه"],
        faqs: [
          { q: "د نوم پټۍ چېرته ښکاري؟", a: "د چوکاټ په لاندې کیڼ لور. ډله وټاکئ او په مخکتنه کې یې د خوځولو لپاره راکاږئ." },
          { q: "د نوم پټۍ څومره وخت پر پرده پاتې کېږي؟", a: "۵ ثانیې. د بدلولو لپاره د کلیپونو څنډې راکاږئ؛ وتل په پای کې چلېږي." },
          { q: "ایا د نوم پټۍ په عمودي ویډیو کې کارولی شم؟", a: "هو. له لاندینۍ خوندي سیمې یې پورته کړئ چې د اپ تڼۍ یې پټه نه کړي." },
        ],
      },
      fa: {
        navTitle: "قالب نوار نام",
        title: "قالب رایگان نوار نام برای ویدیو",
        description: "قالب رایگان نوار نام: یک نوار رنگی با نام و نقش که پایین قاب لغزیده وارد می‌شود و بیرون می‌رود. برای مصاحبه، سخنرانی و ولاگ.",
        h1: "قالب نوار نام",
        intro: "نشان دهید چه کسی صحبت می‌کند: نواری که لغزیده می‌آید، نام و زیرش نقش، و بعد دوباره لغزیده می‌رود.",
        cta: "استفاده از قالب نوار نام",
        uses: ["نام در مصاحبه‌ها", "عنوان سخنران در همایش‌ها", "مکان‌ها در ویدیوهای سفر"],
        faqs: [
          { q: "نوار نام کجا دیده می‌شود؟", a: "پایین سمت چپ قاب. گروه را انتخاب کنید و روی پیش‌نمایش بکشید تا جابه‌جا شود." },
          { q: "نوار نام چقدر روی صفحه می‌ماند؟", a: "۵ ثانیه. برای تغییر، لبه کلیپ‌ها را بکشید؛ لغزش خروج در پایان پخش می‌شود." },
          { q: "آیا می‌توانم نوار نام را در ویدیوی عمودی استفاده کنم؟", a: "بله. آن را بالاتر از ناحیه امن پایین ببرید تا دکمه‌های برنامه نپوشانندش." },
        ],
      },
    },
  },
  {
    slug: "quote",
    template: "quote",
    ratio: "1:1",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Quote video template",
        title: "Quote Video Template for Social Media",
        description: "A free square quote video template: a quote mark, the quote appearing word by word and the author's name. Ready for Instagram, LinkedIn and Facebook posts.",
        h1: "Quote video template",
        intro: "A square card with a quote mark that pops in, your quote appearing word by word in a serif font, and the author's name underneath.",
        cta: "Use the quote template",
        uses: ["Instagram and LinkedIn posts", "Customer reviews", "Daily quotes and tips"],
        faqs: [
          { q: "What size is the quote template?", a: "It opens as a 1:1 square at 1080×1080. Switch to 4:5 or 9:16 in the canvas settings if you need." },
          { q: "Can I add music to the quote video?", a: "Yes. Add a song in the Audio panel and fade it out at the end." },
          { q: "Can I put a photo behind the quote?", a: "Yes. Delete the dark background clip and add a photo on the main track, or set the canvas background to Image." },
        ],
      },
      ps: {
        navTitle: "د وینا ویډیو کينډۍ",
        title: "د ټولنیزو رسنیو لپاره د وینا ویډیو کينډۍ",
        description: "د وینا مربع وړیا ویډیو کينډۍ: د وینا نښه، وینا چې کلمه په کلمه راښکاري او د ویونکي نوم. د Instagram، LinkedIn او Facebook پوسټونو لپاره چمتو.",
        h1: "د وینا ویډیو کينډۍ",
        intro: "یو مربع کارت له یوې د وینا نښې سره چې په ټوپ راښکاري، ستاسو وینا چې کلمه په کلمه راځي، او لاندې یې د ویونکي نوم.",
        cta: "د وینا کينډۍ وکاروئ",
        uses: ["د Instagram او LinkedIn پوسټونه", "د پیرودونکو نظرونه", "ورځنۍ ویناوې او لارښوونې"],
        faqs: [
          { q: "د وینا کينډۍ څومره اندازه لري؟", a: "د ۱۰۸۰×۱۰۸۰ په اندازه ۱:۱ مربع پرانیستل کېږي. که اړتیا وي، د کینوس په تنظیماتو کې ۴:۵ یا ۹:۱۶ ته یې واړوئ." },
          { q: "ایا د وینا ویډیو ته موسیقي ورزیاتولی شم؟", a: "هو. د غږ په برخه کې سندره ورزیاته کړئ او په پای کې یې ورو بنده کړئ." },
          { q: "ایا د وینا شاته انځور ایښودلی شم؟", a: "هو. تیاره شالید کلیپ ړنګ کړئ او په اصلي ټریک کې انځور ورزیات کړئ، یا د کینوس شالید «انځور» کړئ." },
        ],
      },
      fa: {
        navTitle: "قالب ویدیوی نقل قول",
        title: "قالب ویدیوی نقل قول برای شبکه‌های اجتماعی",
        description: "قالب رایگان مربعی ویدیوی نقل قول: علامت نقل قول، متنی که واژه به واژه ظاهر می‌شود و نام گوینده. آماده برای پست‌های Instagram، LinkedIn و Facebook.",
        h1: "قالب ویدیوی نقل قول",
        intro: "یک کارت مربعی با علامت نقل قولی که با پرش می‌آید، نقل قول شما که واژه به واژه با فونت سریف ظاهر می‌شود و نام گوینده زیر آن.",
        cta: "استفاده از قالب نقل قول",
        uses: ["پست‌های Instagram و LinkedIn", "نظر مشتریان", "نقل قول و نکته روزانه"],
        faqs: [
          { q: "اندازه قالب نقل قول چیست؟", a: "به شکل مربع ۱:۱ با ۱۰۸۰×۱۰۸۰ باز می‌شود. اگر لازم است در تنظیمات بوم به ۴:۵ یا ۹:۱۶ ببرید." },
          { q: "آیا می‌توانم به ویدیوی نقل قول موسیقی بدهم؟", a: "بله. در بخش صدا آهنگ بگذارید و در پایان آرام قطعش کنید." },
          { q: "آیا می‌توانم پشت نقل قول عکس بگذارم؟", a: "بله. کلیپ پس‌زمینه تیره را حذف کنید و روی تراک اصلی عکس بگذارید، یا پس‌زمینه بوم را «عکس» کنید." },
        ],
      },
    },
  },
  {
    slug: "product-promo",
    template: "product-promo",
    ratio: "9:16",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Product promo template",
        title: "Product Promo Video Template, Vertical",
        description: "A free vertical product promo template: a NEW badge, product name, price tag and a Shop now button that pulses. Add your product video or photos behind it.",
        h1: "Product promo video template",
        intro: "A 9:16 promo with a spinning badge, a bold product name, a price tag that pops in and a Shop now button. Put your product clips underneath.",
        cta: "Use the product promo template",
        uses: ["Instagram and TikTok shop posts", "Sale and launch announcements", "WhatsApp status ads"],
        faqs: [
          { q: "Where do I put my product photos?", a: "Add them on the main track under the template. Press Make slideshow if you have several photos." },
          { q: "Can I change the price and the button text?", a: "Yes. Select the price or the button label and type your own words." },
          { q: "Can I make the promo landscape?", a: "Yes. Change the canvas to 16:9 and move the text where you want it." },
        ],
      },
      ps: {
        navTitle: "د محصول معرفي کينډۍ",
        title: "د محصول معرفي ویډیو کينډۍ، عمودي",
        description: "د محصول معرفي عمودي وړیا کينډۍ: د «نوی» نښان، د محصول نوم، د بیې لیبل او د «اوس یې واخلئ» درزېدونکې تڼۍ. د خپل محصول ویډیو یا انځورونه شاته کېږدئ.",
        h1: "د محصول معرفي ویډیو کينډۍ",
        intro: "یوه ۹:۱۶ معرفي له څرخېدونکي نښان، پنډ نوم، د بیې لیبل چې په ټوپ راښکاري او د «اوس یې واخلئ» تڼۍ سره. د خپل محصول کلیپونه یې لاندې کېږدئ.",
        cta: "د محصول معرفي کينډۍ وکاروئ",
        uses: ["د Instagram او TikTok پلور پوسټونه", "د تخفیف او نوي محصول اعلانونه", "د WhatsApp سټیټس اعلانونه"],
        faqs: [
          { q: "د محصول انځورونه چېرته کېږدم؟", a: "د کينډۍ لاندې یې په اصلي ټریک کې ورزیات کړئ. که څو انځورونه لرئ، «ننداره جوړه کړئ» کېکاږئ." },
          { q: "ایا بیه او د تڼۍ متن بدلولی شم؟", a: "هو. بیه یا د تڼۍ لیبل وټاکئ او خپلې کلمې ولیکئ." },
          { q: "ایا معرفي پراخه کولی شم؟", a: "هو. کینوس ۱۶:۹ ته واړوئ او متن هر چېرې چې غواړئ یوسئ." },
        ],
      },
      fa: {
        navTitle: "قالب معرفی محصول",
        title: "قالب ویدیوی معرفی محصول، عمودی",
        description: "قالب رایگان عمودی معرفی محصول: نشان «تازه»، نام محصول، برچسب قیمت و دکمه تپنده «همین حالا بخرید». ویدیو یا عکس‌های محصول را پشتش بگذارید.",
        h1: "قالب ویدیوی معرفی محصول",
        intro: "یک معرفی ۹:۱۶ با نشان چرخان، نام پررنگ محصول، برچسب قیمتی که با پرش می‌آید و دکمه «همین حالا بخرید». کلیپ‌های محصول را زیرش بگذارید.",
        cta: "استفاده از قالب معرفی محصول",
        uses: ["پست‌های فروش Instagram و TikTok", "اعلان تخفیف و محصول تازه", "تبلیغ در استوری WhatsApp"],
        faqs: [
          { q: "عکس‌های محصول را کجا بگذارم؟", a: "آن‌ها را روی تراک اصلی زیر قالب اضافه کنید. اگر چند عکس دارید «ساختن نمایش عکس» را بزنید." },
          { q: "آیا می‌توانم قیمت و متن دکمه را تغییر دهم؟", a: "بله. قیمت یا برچسب دکمه را انتخاب کنید و واژه‌های خودتان را بنویسید." },
          { q: "آیا می‌توانم معرفی را افقی کنم؟", a: "بله. بوم را ۱۶:۹ کنید و متن را هر جا خواستید ببرید." },
        ],
      },
    },
  },
  {
    slug: "slideshow",
    template: "slideshow",
    ratio: "16:9",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Slideshow template",
        title: "Photo Slideshow Template with Title",
        description: "A free photo slideshow template: an opening title and subtitle, then your photos with slow zooms and dissolves. Add music and export with no watermark.",
        h1: "Photo slideshow template",
        intro: "Add your photos and the template gives them the same length, alternating slow zooms and dissolves, with a title at the start.",
        cta: "Use the slideshow template",
        uses: ["Trips and holidays", "Birthdays and weddings", "Product and portfolio reels"],
        faqs: [
          { q: "Do I add photos before or after the slideshow template?", a: "Either. If you add photos later, press Make slideshow (on the slideshow tool page) or set their zoom and dissolve by hand." },
          { q: "Can I use videos in the slideshow too?", a: "Yes. Video clips keep their length; photos get the slideshow timing." },
          { q: "How do I change the photo order?", a: "Drag the photos on the main track; they snap together." },
        ],
      },
      ps: {
        navTitle: "د نندارې کينډۍ",
        title: "د انځورونو د نندارې کينډۍ له سرلیک سره",
        description: "د انځورونو د نندارې وړیا کينډۍ: د پیل سرلیک او فرعي سرلیک، بیا ستاسو انځورونه له ورو زوم او ورو بدلون سره. موسیقي ورزیاته او بې واټرمارکه اېکسپورټ یې کړئ.",
        h1: "د انځورونو د نندارې کينډۍ",
        intro: "خپل انځورونه ورزیات کړئ او کينډۍ ورته یو شان اوږدوالی، په وار ورو زوم او ورو بدلونونه ورکوي، او په پیل کې سرلیک.",
        cta: "د نندارې کينډۍ وکاروئ",
        uses: ["سفرونه او رخصتۍ", "د زېږون ورځې او ودونه", "د محصول او کارونو ننداره"],
        faqs: [
          { q: "ایا انځورونه د نندارې کينډۍ مخکې ورزیات کړم که وروسته؟", a: "هر یو. که انځورونه وروسته ورزیاتوئ، «ننداره جوړه کړئ» (د نندارې د وسیلې په پاڼه کې) کېکاږئ یا زوم او ورو بدلون یې په لاس وټاکئ." },
          { q: "ایا په ننداره کې ویډیوګانې هم کارولی شم؟", a: "هو. ویډیو کلیپونه خپل اوږدوالی ساتي؛ انځورونه د نندارې وخت اخلي." },
          { q: "د انځورونو ترتیب څنګه بدل کړم؟", a: "انځورونه په اصلي ټریک کې راکاږئ؛ سره نښلي." },
        ],
      },
      fa: {
        navTitle: "قالب نمایش عکس",
        title: "قالب نمایش عکس با عنوان",
        description: "قالب رایگان نمایش عکس: عنوان و زیرعنوان آغاز، بعد عکس‌های شما با زوم آهسته و محو تدریجی. موسیقی بگذارید و بدون واترمارک خروجی بگیرید.",
        h1: "قالب نمایش عکس",
        intro: "عکس‌ها را اضافه کنید تا قالب به آن‌ها طول یکسان، زوم آهسته متناوب و محو تدریجی بدهد، با عنوانی در آغاز.",
        cta: "استفاده از قالب نمایش عکس",
        uses: ["سفر و تعطیلات", "زادروز و عروسی", "نمایش محصول و نمونه کار"],
        faqs: [
          { q: "عکس‌ها را پیش از قالب نمایش عکس اضافه کنم یا بعد؟", a: "هر دو. اگر عکس‌ها را بعداً اضافه کنید، «ساختن نمایش عکس» (در صفحه ابزار نمایش عکس) را بزنید یا زوم و محو را دستی بگذارید." },
          { q: "آیا در نمایش عکس می‌توانم ویدیو هم بگذارم؟", a: "بله. کلیپ‌های ویدیو طول خود را نگه می‌دارند؛ عکس‌ها زمان‌بندی نمایش را می‌گیرند." },
          { q: "ترتیب عکس‌ها را چطور عوض کنم؟", a: "عکس‌ها را روی تراک اصلی بکشید؛ به هم می‌چسپند." },
        ],
      },
    },
  },
  {
    slug: "podcast-clip",
    template: "podcast-clip",
    ratio: "9:16",
    updated: "2026-12-05",
    copy: {
      en: {
        navTitle: "Podcast clip template",
        title: "Podcast Clip Template with Captions",
        description: "A free vertical podcast clip template: episode title bar, show name, progress bar and word-highlight captions. Turn a talking clip into a Reel or Short.",
        h1: "Podcast clip template",
        intro: "Turn a talking clip into a vertical video with an episode title at the top, a progress bar at the bottom and big word-highlight captions.",
        cta: "Use the podcast clip template",
        uses: ["Podcast highlights for Reels and Shorts", "Interview soundbites", "Webinar and talk clips"],
        faqs: [
          { q: "Where do the captions in the podcast template come from?", a: "You type them in the Captions panel or import an SRT file. The template sets the word-highlight style." },
          { q: "Can I use an audio-only podcast?", a: "Yes. Add the audio, then add a photo or a colour background on the main track for the picture." },
          { q: "How long should a podcast clip be?", a: "30 to 60 seconds works well for Reels and Shorts. Stretch the template's clips to match." },
        ],
      },
      ps: {
        navTitle: "د پوډکاسټ کلیپ کينډۍ",
        title: "د پوډکاسټ کلیپ کينډۍ له لاندې لیکنو سره",
        description: "د پوډکاسټ کلیپ عمودي وړیا کينډۍ: د برخې سرلیک پټۍ، د خپرونې نوم، د پرمختګ پټۍ او د کلمې برجسته لاندې لیکنې. د خبرو کلیپ په Reel یا Short بدل کړئ.",
        h1: "د پوډکاسټ کلیپ کينډۍ",
        intro: "د خبرو کلیپ په عمودي ویډیو بدل کړئ: پورته د برخې سرلیک، لاندې د پرمختګ پټۍ او د کلمې برجسته لویې لاندې لیکنې.",
        cta: "د پوډکاسټ کلیپ کينډۍ وکاروئ",
        uses: ["د Reels او Shorts لپاره د پوډکاسټ غوره برخې", "د مرکو لنډې خبرې", "د وېبینار او ویناوو کلیپونه"],
        faqs: [
          { q: "د پوډکاسټ په کينډۍ کې لاندې لیکنې له کومه راځي؟", a: "تاسو یې د لاندې لیکنو په برخه کې لیکئ یا SRT فایل راوړئ. کينډۍ د کلمې برجسته کولو ډول ټاکي." },
          { q: "ایا یوازې غږیز پوډکاسټ کارولی شم؟", a: "هو. غږ ورزیات کړئ، بیا د انځور لپاره په اصلي ټریک کې انځور یا رنګي شالید ورزیات کړئ." },
          { q: "د پوډکاسټ کلیپ باید څومره اوږد وي؟", a: "د Reels او Shorts لپاره ۳۰ تر ۶۰ ثانیې ښه دي. د کينډۍ کلیپونه ورسره برابر وغځوئ." },
        ],
      },
      fa: {
        navTitle: "قالب کلیپ پادکست",
        title: "قالب کلیپ پادکست با زیرنویس",
        description: "قالب رایگان عمودی کلیپ پادکست: نوار عنوان قسمت، نام برنامه، نوار پیشرفت و زیرنویس با برجسته‌سازی واژه. یک کلیپ گفتاری را به Reel یا Short تبدیل کنید.",
        h1: "قالب کلیپ پادکست",
        intro: "یک کلیپ گفتاری را به ویدیوی عمودی تبدیل کنید: عنوان قسمت در بالا، نوار پیشرفت در پایین و زیرنویس بزرگ با برجسته‌سازی واژه.",
        cta: "استفاده از قالب کلیپ پادکست",
        uses: ["بهترین بخش‌های پادکست برای Reels و Shorts", "جمله‌های کوتاه مصاحبه", "کلیپ وبینار و سخنرانی"],
        faqs: [
          { q: "زیرنویس‌های قالب پادکست از کجا می‌آیند؟", a: "آن‌ها را در بخش زیرنویس می‌نویسید یا فایل SRT وارد می‌کنید. قالب سبک برجسته‌سازی واژه را می‌گذارد." },
          { q: "آیا می‌توانم پادکست فقط صوتی را استفاده کنم؟", a: "بله. صدا را اضافه کنید، بعد برای تصویر روی تراک اصلی یک عکس یا پس‌زمینه رنگی بگذارید." },
          { q: "کلیپ پادکست چقدر باید باشد؟", a: "۳۰ تا ۶۰ ثانیه برای Reels و Shorts خوب است. کلیپ‌های قالب را به همان اندازه بکشید." },
        ],
      },
    },
  },
];

export const TEMPLATE_SLUGS = TEMPLATE_PAGES.map((t) => t.slug);

export function getTemplatePage(slug: string) {
  return TEMPLATE_PAGES.find((t) => t.slug === slug);
}
