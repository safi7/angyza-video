// After `next build`: lists the built files the editor needs offline, for public/sw.js to keep after the first
// editor visit. Leaves out source maps, the in-browser AI runtime (.wasm) and anything over 2 MB (smart-tool
// libraries are kept the first time they are used instead).
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".next/static");
const out = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (!/\.(map|wasm|ts)$/.test(e.name) && fs.statSync(p).size <= 2 * 1024 * 1024) out.push("/_next/static/" + path.relative(root, p).split(path.sep).join("/"));
  }
};
walk(root);
const version = fs.readFileSync(".next/BUILD_ID", "utf8").trim();
fs.writeFileSync("public/sw-assets.json", JSON.stringify({ version, assets: out.sort() }));
console.log(`sw-assets: ${out.length} files for build ${version}`);
