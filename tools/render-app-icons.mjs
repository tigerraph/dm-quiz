#!/usr/bin/env node
/*
 * Home Screen icons: the wordmark on the dark ground -> assets/app/*.png
 *
 * DM has no logo (docs/design-tokens.md): the name set in Poppins ExtraBold is the
 * wordmark, as on assets/img/og.png. The icon stacks it on two lines, white on the
 * dark ground, with the teal accent under it. The maskable icon keeps everything
 * inside the central 80 % circle, so Android can crop it to any shape.
 *
 *   PLAYWRIGHT=~/Claude/Projects/boomerang-web/node_modules/playwright node tools/render-app-icons.mjs
 *
 * Needs Playwright, which this repo does not install (see tools/render-thumbs.mjs).
 * The PNGs are committed; run this only when the icon design changes.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const font = readFileSync(join(root, "assets", "fonts", "poppins-800-latin.woff2")).toString("base64");

// size: output px; pad: share of the edge kept empty on each side (maskable needs ~10 % + the circle)
const ICONS = [
  { file: "icon-512.png", size: 512, pad: 0.12 },
  { file: "icon-192.png", size: 192, pad: 0.12 },
  { file: "apple-touch-icon.png", size: 180, pad: 0.12 },   // iOS rounds the corners itself
  { file: "icon-maskable-512.png", size: 512, pad: 0.22 },
  { file: "favicon-32.png", size: 32, pad: 0.04, short: true },
];

const page = ({ size, pad, short }) => `<!doctype html><html><head><style>
@font-face{font-family:P;font-weight:800;src:url(data:font/woff2;base64,${font}) format('woff2');}
html,body{margin:0;width:${size}px;height:${size}px;background:#1B2329;overflow:hidden}
.w{position:absolute;inset:${size * pad}px;display:flex;flex-direction:column;justify-content:center;
   font-family:P;font-weight:800;color:#fff;letter-spacing:-.01em;line-height:1.02}
.w span{display:block;white-space:nowrap}
.bar{height:${Math.max(2, Math.round(size * 0.035))}px;width:34%;background:#5EB9A9;border-radius:99px;margin-top:${size * 0.05}px}
</style></head><body><div class="w" id="w">${short
  ? `<span style="font-size:${size * 0.62}px;text-align:center">D</span>`
  : `<span id="a">Democracy</span><span id="b">Matters</span><div class="bar"></div>`}</div>
</body></html>`;

let pw;
try {
  pw = process.env.PLAYWRIGHT ? createRequire(import.meta.url)(process.env.PLAYWRIGHT.replace(/^~/, process.env.HOME)) : await import("playwright");
} catch (e) {
  console.error("Playwright not found. Set PLAYWRIGHT=/path/to/node_modules/playwright (see the header of this file).");
  process.exit(1);
}
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await pw.chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
mkdirSync(join(root, "assets", "app"), { recursive: true });
for (const ic of ICONS) {
  const p = await browser.newPage({ viewport: { width: ic.size, height: ic.size }, deviceScaleFactor: 1 });
  await p.setContent(page(ic), { waitUntil: "load" });
  await p.evaluate(async () => {
    await document.fonts.ready;
    // fit «Democracy» to the free width; «Matters» takes the same size
    const w = document.getElementById("w"), a = document.getElementById("a"), b = document.getElementById("b");
    if (!a) return;
    a.style.fontSize = b.style.fontSize = "200px";
    const fs = Math.floor(200 * w.clientWidth / a.scrollWidth);
    a.style.fontSize = b.style.fontSize = fs + "px";
  });
  await p.screenshot({ path: join(root, "assets", "app", ic.file), omitBackground: false });
  await p.close();
  console.log("assets/app/" + ic.file);
}
await browser.close();
