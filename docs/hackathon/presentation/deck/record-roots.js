// Records the family-roots clip of the running app (http://localhost:3000) after the two searches were merged:
// /roots landing -> home search with the Family roots interest -> a local -> the request form in family-roots mode (no submit).
// Run: node record-roots.js   -> img/gif-2-family-roots.gif (the older img/gif-2-family-village.gif is left alone)
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || "C:/hackathon/tools/ms-playwright";
const { chromium } = require("playwright");
const ffmpeg = require("ffmpeg-static");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BASE = "http://localhost:3000";
const SIZE = { width: 1280, height: 800 };
const VID = path.resolve("video-roots");
fs.rmSync(VID, { recursive: true, force: true });
fs.mkdirSync(VID);

const CURSOR = () => {
  const add = () => {
    const d = document.createElement("div");
    d.id = "__cursor";
    Object.assign(d.style, { position: "fixed", left: "-50px", top: "-50px", width: "22px", height: "22px", borderRadius: "50%",
      background: "rgba(246,201,69,.85)", border: "2px solid #0c2114", zIndex: 2147483647, pointerEvents: "none",
      transform: "translate(-50%,-50%)", transition: "transform .12s" });
    document.body.appendChild(d);
    const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.head.appendChild(st);
    addEventListener("mousemove", (e) => { d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", () => { d.style.transform = "translate(-50%,-50%) scale(.6)"; }, true);
    addEventListener("mouseup", () => { d.style.transform = "translate(-50%,-50%)"; }, true);
  };
  if (document.body) add(); else addEventListener("DOMContentLoaded", add);
};
const pause = (p, ms) => p.waitForTimeout(ms);
const slowType = (loc, text) => loc.pressSequentially(text, { delay: 50 });
async function go(p, loc, { click = true, wait = 350 } = {}) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 });
  await pause(p, wait);
  if (click) await loc.click();
}
const smoothBy = (p, dy) => p.evaluate((d) => scrollBy({ top: d, behavior: "smooth" }), dy);
const centre = (loc) => loc.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "smooth" }));

(async () => {
  const browser = await chromium.launch();
  // Warm up the dev server so the clip shows no "Loading…".
  {
    const p = await browser.newPage();
    for (const u of ["/roots", "/?tags=family-roots"]) await p.goto(BASE + u, { waitUntil: "networkidle" });
    await p.locator('a[href*="/programs/"]').first().click(); await p.waitForURL(/\/programs\//); await p.waitForLoadState("networkidle");
    await p.close();
  }
  const ctx = await browser.newContext({ viewport: SIZE, recordVideo: { dir: VID, size: SIZE } });
  await ctx.addInitScript(CURSOR);
  const p = await ctx.newPage();
  const t0 = Date.now();
  await p.goto(BASE + "/roots", { waitUntil: "networkidle" });
  await p.mouse.move(640, 300);
  const start = (Date.now() - t0) / 1000;
  await pause(p, 900);
  await smoothBy(p, 380);
  await pause(p, 2200); // read "How it works"
  await smoothBy(p, -600);
  await pause(p, 500);
  await go(p, p.getByRole("link", { name: "Find a local for a family visit" }), { wait: 400 });
  await p.waitForURL(/tags=family-roots/); await p.waitForLoadState("networkidle");
  await pause(p, 900);
  const card = p.locator('a[href*="/programs/"]').first();
  await centre(card);
  await pause(p, 1600);
  await go(p, card, { wait: 400 });
  await p.waitForURL(/\/programs\//); await p.waitForLoadState("networkidle");
  await pause(p, 900);
  const toggle = p.getByRole("button", { name: /my family.s roots/ });
  await centre(toggle);
  await pause(p, 600);
  await go(p, toggle, { click: false, wait: 900 });
  const place = p.getByRole("textbox", { name: /Town or village/ });
  await centre(place);
  await pause(p, 500);
  await go(p, place, { wait: 200 });
  await slowType(place, "Karlowitz");
  await go(p, p.getByRole("button", { name: "German", exact: true }), { wait: 200 });
  await go(p, p.getByRole("button", { name: "English", exact: true }), { wait: 200 });
  const story = p.getByRole("textbox", { name: /What do you know/ });
  await centre(story);
  await pause(p, 400);
  await go(p, story, { wait: 200 });
  await slowType(story, "Grandpa was born in Karlowitz in 1938. We have one afternoon.");
  await pause(p, 400);
  const name = p.getByRole("textbox", { name: "Your name" });
  await centre(name);
  await pause(p, 400);
  await go(p, name, { wait: 200 });
  await slowType(name, "Lena Weber");
  await go(p, p.getByRole("textbox", { name: "Email" }), { wait: 200 });
  await slowType(p.getByRole("textbox", { name: "Email" }), "lena@example.com");
  const send = p.getByRole("button", { name: "Send my request" });
  await centre(send);
  await pause(p, 400);
  await go(p, send, { click: false });
  await pause(p, 1400);
  const video = p.video();
  await ctx.close();
  const webm = await video.path();
  const gif = path.resolve("img", "gif-2-family-roots.gif");
  execFileSync(ffmpeg, ["-y", "-ss", String(start), "-i", webm, "-vf",
    "fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    "-loop", "0", gif], { stdio: "ignore" });
  // A few stills to check the clip without playing it.
  for (const [i, t] of [[1, 2], [2, 9], [3, 16], [4, 24], [5, 30]]) {
    try { execFileSync(ffmpeg, ["-y", "-ss", String(start + t), "-i", webm, "-frames:v", "1", path.join(VID, `still-${i}.png`)], { stdio: "ignore" }); } catch {}
  }
  console.log("gif-2-family-roots", (fs.statSync(gif).size / 1e6).toFixed(1) + " MB", "seconds:", ((Date.now() - t0) / 1000 - start).toFixed(0));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
