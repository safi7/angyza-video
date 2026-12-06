// Tells Bing, Yandex and other IndexNow search engines (Bing also feeds ChatGPT and Copilot search) that pages
// changed, so they crawl them sooner. Run after each production deploy:
//   node scripts/indexnow.mjs              every URL in the live sitemap
//   node scripts/indexnow.mjs /stabilize-video /fa/stabilize-video   only these paths
//   node scripts/indexnow.mjs --dry-run    print the URLs, send nothing
// The key is public by design: search engines check it at https://video.angyza.com/<key>.txt.
const KEY = "3c6d509e64ef943d0c3c7b07cac44a5d";
const SITE = process.env.SITE_URL ?? "https://video.angyza.com";
const host = new URL(SITE).host;
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const paths = args.filter((a) => a.startsWith("/"));

async function sitemapUrls() {
  const res = await fetch(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap: HTTP ${res.status}`);
  const xml = await res.text();
  return [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()))];
}

const keyRes = await fetch(`${SITE}/${KEY}.txt`);
if (!dry && (!keyRes.ok || (await keyRes.text()).trim() !== KEY)) {
  console.error(`The key file ${SITE}/${KEY}.txt is not live yet. Deploy first.`);
  process.exit(1);
}
const urlList = paths.length ? paths.map((p) => SITE + p) : await sitemapUrls();
const own = urlList.filter((u) => new URL(u).host === host);
console.log(`${own.length} URLs for ${host}`);
if (dry) {
  console.log(own.join("\n"));
  process.exit(0);
}
// One request takes up to 10,000 URLs.
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: own.slice(0, 10000) }),
});
// 200 and 202 both mean accepted.
console.log(res.ok ? `Sent. HTTP ${res.status}` : `Failed. HTTP ${res.status} ${await res.text()}`);
process.exit(res.ok ? 0 : 1);
