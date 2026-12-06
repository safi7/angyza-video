/**
 * Copies the MediaPipe runtime (WebAssembly, ES module build) from node_modules into public/, so the vision smart
 * tools load it from this site instead of a CDN. Runs before `dev` and `build`; the output is not committed.
 *   node scripts/copy-vision.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const pkg = path.join(root, "node_modules/@mediapipe/tasks-vision");
const { version } = JSON.parse(fs.readFileSync(path.join(pkg, "package.json"), "utf8"));
const out = path.join(root, "public/vendor/mediapipe", version);
fs.mkdirSync(out, { recursive: true });
for (const f of ["vision_wasm_module_internal.js", "vision_wasm_module_internal.wasm"]) {
  const src = path.join(pkg, "wasm", f);
  const dst = path.join(out, f);
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst);
}
console.log(`MediaPipe ${version} runtime → public/vendor/mediapipe/${version}`);
