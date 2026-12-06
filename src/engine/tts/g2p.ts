/**
 * English text → phonemes for the Kokoro voice model (American English, misaki-style symbols), without espeak (GPL).
 * Words come from the CMU Pronouncing Dictionary (BSD-style licence, downloaded once); numbers are spelled out; a
 * word not in the dictionary is built from a known stem plus a suffix, else read with simple spelling rules.
 * Pure functions: the worker passes in the parsed dictionary.
 */

export type Dict = Map<string, string>;

/** CMUdict text ("word  AH0 B AW1 T") → word → ARPAbet. First pronunciation wins; "word(2)" variants are skipped. */
export function parseCmuDict(text: string): Dict {
  const d: Dict = new Map();
  for (const line of text.split("\n")) {
    const sp = line.indexOf(" ");
    if (sp <= 0 || line.startsWith(";;;")) continue;
    const word = line.slice(0, sp);
    if (word.includes("(")) continue;
    const hash = line.indexOf("#");
    const pron = (hash > 0 ? line.slice(sp + 1, hash) : line.slice(sp + 1)).trim();
    if (!d.has(word)) d.set(word, pron);
  }
  return d;
}

const VOWELS: Record<string, [string, string]> = {
  // ARPAbet → [stressed, unstressed]
  AA: ["ɑ", "ɑ"],
  AE: ["æ", "æ"],
  AH: ["ʌ", "ə"],
  AO: ["ɔ", "ɔ"],
  AW: ["W", "W"],
  AY: ["I", "I"],
  EH: ["ɛ", "ɛ"],
  ER: ["ɜɹ", "əɹ"],
  EY: ["A", "A"],
  IH: ["ɪ", "ɪ"],
  IY: ["i", "i"],
  OW: ["O", "O"],
  OY: ["Y", "Y"],
  UH: ["ʊ", "ʊ"],
  UW: ["u", "u"],
};
const CONS: Record<string, string> = {
  B: "b", CH: "ʧ", D: "d", DH: "ð", F: "f", G: "ɡ", HH: "h", JH: "ʤ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ",
  P: "p", R: "ɹ", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};

/** ARPAbet ("W AO1 T ER0") → misaki phonemes ("wˈɔɾəɹ"): stress marks go right before the vowel; American flap t/d. */
export function arpaToMisaki(arpa: string): string {
  const ph = arpa.split(/\s+/).filter(Boolean);
  let out = "";
  for (let i = 0; i < ph.length; i++) {
    const p = ph[i]!;
    const base = p.replace(/\d/, "");
    const stress = p.match(/\d/)?.[0];
    const v = VOWELS[base];
    if (v) {
      out += (stress === "1" ? "ˈ" : stress === "2" ? "ˌ" : "") + (stress === "0" ? v[1] : v[0]);
      continue;
    }
    // Flap: t or d between a vowel (or r) and an unstressed vowel, as in "water", "city", "ladder".
    if ((base === "T" || base === "D") && i > 0 && i + 1 < ph.length) {
      const prev = ph[i - 1]!.replace(/\d/, "");
      const next = ph[i + 1]!;
      if ((VOWELS[prev] || prev === "R") && /0$/.test(next) && VOWELS[next.replace(/\d/, "")]) {
        out += "ɾ";
        continue;
      }
    }
    out += CONS[base] ?? "";
  }
  return out;
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** 0 … 999,999,999,999 in words. */
export function numberWords(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (n < 0) return `minus ${numberWords(-n)}`;
  n = Math.floor(n);
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ""}`;
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]] as const) {
    if (n >= size) return `${numberWords(Math.floor(n / size))} ${name}${n % size ? ` ${numberWords(n % size)}` : ""}`;
  }
  return String(n);
}

/** Years read as pairs ("1999" → nineteen ninety nine, "2024" → twenty twenty four), other numbers plainly. */
function readNumber(s: string): string {
  const clean = s.replace(/,/g, "");
  if (/^\d+\.\d+$/.test(clean)) {
    const [a, b] = clean.split(".");
    return `${numberWords(Number(a))} point ${[...b!].map((d) => ONES[Number(d)]).join(" ")}`;
  }
  const n = Number(clean);
  if (/^\d{4}$/.test(clean) && n >= 1100 && n < 2100 && n % 1000 >= 10 && !(n >= 2000 && n < 2010)) {
    const hi = Math.floor(n / 100);
    const lo = n % 100;
    return `${numberWords(hi)} ${lo < 10 ? `oh ${ONES[lo]}` : numberWords(lo)}`;
  }
  return numberWords(n);
}

const ABBR: Record<string, string> = {
  "mr.": "mister", "mrs.": "missus", "ms.": "miz", "dr.": "doctor", "st.": "saint", "vs.": "versus", "etc.": "et cetera",
  "e.g.": "for example", "i.e.": "that is", "&": "and", "%": "percent", "+": "plus", "=": "equals", "@": "at",
};

/** Text → words and punctuation marks the model knows. */
export function normalize(text: string): string[] {
  let t = text.replace(/[‘’]/g, "'").replace(/[–]/g, "—").replace(/\s+/g, " ").trim();
  t = t.replace(/\$(\d[\d,]*)\.(\d\d)\b/g, (_, d: string, c: string) => `${d} dollars${Number(c) ? ` ${Number(c)} cents` : ""}`);
  t = t.replace(/\$(\d[\d,]*(?:\.\d+)?)/g, (_, n: string) => `${n} dollars`);
  t = t.replace(/(\d)%/g, "$1 %");
  const out: string[] = [];
  for (const raw of t.split(" ")) {
    const low = raw.toLowerCase();
    if (ABBR[low]) {
      out.push(...ABBR[low]!.split(" "));
      continue;
    }
    // Split leading / trailing punctuation off the word.
    const m = raw.match(/^([("“"]*)(.*?)([.,!?;:)"”…—]*)$/);
    const lead = m?.[1] ?? "";
    let core = m?.[2] ?? raw;
    const trail = m?.[3] ?? "";
    for (const ch of lead) out.push(ch === "“" || ch === '"' ? "“" : ch);
    if (/^\d[\d,]*(\.\d+)?(st|nd|rd|th)?$/i.test(core)) {
      const ord = core.match(/(st|nd|rd|th)$/i);
      core = core.replace(/(st|nd|rd|th)$/i, "");
      let words = readNumber(core);
      if (ord) words = ordinal(words);
      out.push(...words.split(" "));
    } else if (/\d/.test(core) && /[a-z]/i.test(core)) {
      // "1080p", "4K", "mp4": numbers read as numbers, letters as letters (or as a word when long enough).
      for (const part of core.split(/(\d+)/)) {
        if (!part) continue;
        // "1080p" is "ten eighty p", "720p" "seven twenty p".
        const pairs = /^\d{3,4}$/.test(part) && Number(part) % 100 >= 10 ? `${numberWords(Math.floor(Number(part) / 100))} ${numberWords(Number(part) % 100)}` : null;
        if (/^\d+$/.test(part)) out.push(...(pairs ?? readNumber(part)).split(" "));
        else if (part.length <= 3) out.push(...part.toUpperCase().split(""));
        else out.push(part);
      }
    } else if (core) {
      for (const part of core.split(/(?<=[a-z])-(?=[a-z])/i)) if (part) out.push(part);
    }
    for (const ch of trail) out.push(ch === '"' ? "”" : ch);
  }
  return out;
}

function ordinal(words: string) {
  const w = words.split(" ");
  const last = w.pop()!;
  const map: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
  const o = map[last] ?? (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return [...w, o].join(" ");
}

const PUNCT = new Set([".", ",", "!", "?", ";", ":", "—", "…", "(", ")", "“", "”"]);

/** Simple spelling rules for a word not in the dictionary (names, new words). Rough, but always says something. */
function spell(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z']/g, "");
  const rules: [RegExp, string][] = [
    [/^tion/, "ʃən"], [/^sion/, "ʒən"], [/^ph/, "f"], [/^sh/, "ʃ"], [/^ch/, "ʧ"], [/^th/, "θ"], [/^wh/, "w"], [/^ck/, "k"],
    [/^ng/, "ŋ"], [/^qu/, "kw"], [/^ee/, "i"], [/^ea/, "i"], [/^oo/, "u"], [/^ou/, "W"], [/^ow/, "O"], [/^oi/, "Y"],
    [/^oy/, "Y"], [/^ai/, "A"], [/^ay/, "A"], [/^au/, "ɔ"], [/^aw/, "ɔ"], [/^ie/, "i"], [/^ei/, "A"], [/^igh/, "I"],
    [/^a(?=[^aeiou]e\b)/, "A"], [/^i(?=[^aeiou]e\b)/, "I"], [/^o(?=[^aeiou]e\b)/, "O"], [/^u(?=[^aeiou]e\b)/, "u"],
    [/^e\b/, ""], [/^a/, "æ"], [/^e/, "ɛ"], [/^i/, "ɪ"], [/^o/, "ɑ"], [/^u/, "ʌ"], [/^y\b/, "i"], [/^y/, "j"],
    [/^c(?=[eiy])/, "s"], [/^c/, "k"], [/^g(?=[eiy])/, "ʤ"], [/^g/, "ɡ"], [/^j/, "ʤ"], [/^x/, "ks"], [/^r/, "ɹ"],
    [/^'/, ""], [/^([bdfhklmnpstvwz])\1?/, "$1"],
  ];
  let out = "";
  let rest = w;
  let guard = 0;
  while (rest && guard++ < 64) {
    let hit = false;
    for (const [re, rep] of rules) {
      const m = rest.match(re);
      if (m) {
        out += m[0].replace(re, rep);
        rest = rest.slice(m[0].length || 1);
        hit = true;
        break;
      }
    }
    if (!hit) rest = rest.slice(1);
  }
  // Stress the first vowel.
  return out.replace(/([AIOWYæɑɔəɛɪʊʌiu])/, "ˈ$1");
}

const SUFFIX: [string, string][] = [
  ["'s", "z"], ["s", "z"], ["es", "ᵻz"], ["ed", "d"], ["ing", "ɪŋ"], ["ly", "li"], ["er", "əɹ"], ["ers", "əɹz"], ["ness", "nəs"], ["ful", "fəl"],
];

const FUNCTION_WORDS = new Set("a an the of at as to for or and but in on by from with is are was were be it its than that".split(" "));

/** Words the dictionary doesn't know that AngCut users will type often (brand and app names, places), as phonemes. */
const LEXICON: Record<string, string> = {
  angcut: "ˈæŋkˌʌt", angyza: "æŋɡˈizə", youtube: "jˈuˌtub", tiktok: "tˈɪktˌɑk", instagram: "ˈɪnstəɡɹˌæm", kabul: "kˈɑbʊl",
  afghanistan: "æfɡˈænɪstˌæn", pashto: "pˈʌʃtO", dari: "dˈɑɹi", ok: "ˌOkˈA", okay: "ˌOkˈA", vlog: "vlˈɑɡ", emoji: "ɪmˈOʤi",
};

/** One word → phonemes. */
export function wordPhonemes(word: string, dict: Dict): string {
  const w = word.toLowerCase();
  if (LEXICON[w.replace(/'s$/, "")]) {
    const base = LEXICON[w.replace(/'s$/, "")]!;
    return base + (w.endsWith("'s") ? (/[ptkfθ]$/.test(base) ? "s" : "z") : "");
  }
  const hit = dict.get(w);
  // Small words are said without stress ("at", "of", "the"), as in normal speech.
  if (hit) return FUNCTION_WORDS.has(w) ? arpaToMisaki(hit).replace(/[ˈˌ]/g, "") : arpaToMisaki(hit);
  for (const [suf, ph] of SUFFIX) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) {
      const stem = dict.get(w.slice(0, -suf.length)) ?? dict.get(`${w.slice(0, -suf.length)}e`);
      if (stem) return arpaToMisaki(stem) + ph;
    }
  }
  // Acronyms (all capitals, up to 5 letters) are read letter by letter.
  if (/^[A-Z]{2,5}$/.test(word)) return [...w].map((c) => (dict.get(c) ? arpaToMisaki(dict.get(c)!) : "")).join(" ");
  return spell(w);
}

/** Text → one phoneme string per chunk of at most `max` symbols, split at sentence ends, then commas. */
export function textToPhonemes(text: string, dict: Dict, max = 400): string[] {
  const tokens = normalize(text);
  const chunks: string[] = [];
  let cur = "";
  const flush = () => {
    if (cur.trim()) chunks.push(cur.trim());
    cur = "";
  };
  for (const tok of tokens) {
    const piece = PUNCT.has(tok) ? tok : (cur && !cur.endsWith(" ") && !/[(“]$/.test(cur) ? " " : "") + wordPhonemes(tok, dict);
    if (PUNCT.has(tok) && (tok === "(" || tok === "“")) cur += (cur ? " " : "") + tok;
    else cur += piece;
    if ((tok === "." || tok === "!" || tok === "?") && cur.length > max * 0.5) flush();
    else if (cur.length > max) {
      const cut = Math.max(cur.lastIndexOf(", "), cur.lastIndexOf(" "));
      const head = cur.slice(0, cut > 0 ? cut : cur.length);
      const tail = cut > 0 ? cur.slice(cut + 1) : "";
      chunks.push(head.trim());
      cur = tail;
    }
  }
  flush();
  return chunks;
}
