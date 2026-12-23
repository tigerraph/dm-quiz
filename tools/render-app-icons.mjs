#!/usr/bin/env node
/*
 * Icons and the link preview: the ballot box on the dark ground -> assets/app/*.png, assets/img/og.png
 *
 * The mark is «Ballot box» (picked by Rafa on 23.12.2026, docs/design-tokens.md); its drawings
 * live in src/mark/. The maskable icon shows it smaller, inside the central 80 % circle, so
 * Android can crop it to any shape. The two tab icons use the small drawing (favicon.svg).
 *
 *   PLAYWRIGHT=~/Claude/Projects/boomerang-web/node_modules/playwright node tools/render-app-icons.mjs
 *
 * Needs Playwright, which this repo does not install (see tools/render-thumbs.mjs).
 * The PNGs are committed; run this only when the icon design changes.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const font = readFileSync(join(root, "assets", "fonts", "poppins-800-latin.woff2")).toString("base64");
const svg = name => readFileSync(join(root, "src", "mark", name + ".svg"), "utf8");
const GROUND = "#1B2329";

// size: output px; scale: how large the drawing sits on the ground (1 = as drawn); clear: transparent corners
const ICONS = [
  { file: "icon-512.png", size: 512, svg: "app-icon" },
  { file: "icon-192.png", size: 192, svg: "app-icon" },
  { file: "apple-touch-icon.png", size: 180, svg: "app-icon" },   // iOS rounds the corners itself
  { file: "icon-maskable-512.png", size: 512, svg: "app-icon", scale: 0.5 / 0.62 },
  { file: "favicon-32.png", size: 32, svg: "favicon", clear: true },
  { file: "favicon-16.png", size: 16, svg: "favicon", clear: true },
];

const page = ic => `<!doctype html><html><head><style>
html,body{margin:0;width:${ic.size}px;height:${ic.size}px;background:${ic.clear ? "transparent" : GROUND};overflow:hidden}
svg{display:block;width:${ic.size}px;height:${ic.size}px;transform:scale(${ic.scale || 1})}
</style></head><body>${svg(ic.svg)}</body></html>`;

// the link preview (og:image): the mark over the name
const preview = `<!doctype html><html><head><style>
@font-face{font-family:P;font-weight:800;src:url(data:font/woff2;base64,${font}) format('woff2');}
html,body{margin:0;width:1200px;height:630px;background:${GROUND};overflow:hidden}
body{display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:P;font-weight:800;line-height:1}
svg{display:block;height:150px;width:auto}
p{margin:44px 0 0;color:#5EB9A9;font-size:27px;letter-spacing:.12em;text-indent:.12em}
h1{margin:34px 0 0;color:#fff;font-size:97px;letter-spacing:-.01em;white-space:nowrap}
</style></head><body>${svg("mark-on-dark")}<p>THE LEARNING LOOP</p><h1>Democracy Matters</h1></body></html>`;

let pw;
try {
  pw = process.env.PLAYWRIGHT ? createRequire(import.meta.url)(process.env.PLAYWRIGHT.replace(/^~/, process.env.HOME)) : await import("playwright");
} catch (e) {
  console.error("Playwright not found. Set PLAYWRIGHT=/path/to/node_modules/playwright (see the header of this file).");
  process.exit(1);
}
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await pw.chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
async function shoot(html, width, height, file, clear) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(join(root, file)), { recursive: true });
  await p.screenshot({ path: join(root, file), omitBackground: !!clear });
  await p.close();
  console.log(file);
}
for (const ic of ICONS) await shoot(page(ic), ic.size, ic.size, "assets/app/" + ic.file, ic.clear);
// The slide, handout and role pages name no icon of their own: a browser then asks for these two at the root.
copyFileSync(join(root, "assets/app/apple-touch-icon.png"), join(root, "apple-touch-icon.png"));   // favicon.ico: made once from src/mark/favicon.svg
await shoot(preview, 1200, 630, "assets/img/og.png");
await browser.close();
