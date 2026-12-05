// Records three demo GIFs (Find a local, Family village, I'm hosting) of the running app (http://localhost:3000) and turns them into GIFs in img/.
// Run: node record.js   (needs the dev server running; creates real bookings in the dev database)
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || "C:/hackathon/tools/ms-playwright";
const { chromium } = require("playwright");
const ffmpeg = require("ffmpeg-static");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BASE = "http://localhost:3000";
const SIZE = { width: 1280, height: 800 };
const VID = path.resolve("video");
fs.rmSync(VID, { recursive: true, force: true });
fs.mkdirSync(VID);

// A visible cursor dot, since headless video shows no mouse pointer.
const CURSOR = () => {
  const add = () => {
    const d = document.createElement("div");
    d.id = "__cursor";
    Object.assign(d.style, { position: "fixed", left: "-50px", top: "-50px", width: "22px", height: "22px", borderRadius: "50%",
      background: "rgba(246,201,69,.85)", border: "2px solid #0c2114", zIndex: 2147483647, pointerEvents: "none",
      transform: "translate(-50%,-50%)", transition: "transform .12s" });
    document.body.appendChild(d);
    const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.head.appendChild(st); // hide the Next.js dev badge
    addEventListener("mousemove", (e) => { d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", () => { d.style.transform = "translate(-50%,-50%) scale(.6)"; }, true);
    addEventListener("mouseup", () => { d.style.transform = "translate(-50%,-50%)"; }, true);
  };
  if (document.body) add(); else addEventListener("DOMContentLoaded", add);
};

const pause = (p, ms) => p.waitForTimeout(ms);
const type = (loc, text) => loc.pressSequentially(text, { delay: 35 });
const slowScroll = async (p, dy, steps = 12) => { for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, dy / steps); await pause(p, 40); } };

async function clip(browser, name, storageState, run) {
  if (ONLY.length && !ONLY.some((o) => name.includes(o))) return;
  const ctx = await browser.newContext({ viewport: SIZE, recordVideo: { dir: VID, size: SIZE }, storageState });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  const t0 = Date.now();
  const mark = { start: 0 };
  await run(page, () => { mark.start = (Date.now() - t0) / 1000; });
  await pause(page, 300);
  const video = page.video();
  await ctx.close();
  const webm = await video.path();
  const gif = path.resolve("img", `${name}.gif`);
  // Trim the blank start, 10 fps, 960 px wide, one palette for the whole clip.
  execFileSync(ffmpeg, ["-y", "-ss", String(mark.start), "-i", webm, "-vf",
    "fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    "-loop", "0", gif], { stdio: "ignore" });
  console.log(name, (fs.statSync(gif).size / 1e6).toFixed(1) + " MB");
  return webm;
}

// Move the visible cursor to an element slowly, wait a moment, then click.
async function go(p, loc, { click = true, wait = 350 } = {}) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 });
  await pause(p, wait);
  if (click) await loc.click();
}
const slowType = (loc, text) => loc.pressSequentially(text, { delay: 50 });
const ONLY = process.argv.slice(2); // e.g. node record.js gemini
// The dev server sometimes shows its error page on a first load; reload once before recording.
async function ready(p) { if (await p.getByText("Something went wrong").count()) await p.reload({ waitUntil: "networkidle" }); }
const smoothTo = (p, sel, offset = 100) => p.evaluate(([s, o]) => {
  const el = document.querySelector(s) || [...document.querySelectorAll("h2,h3")].find((h) => h.textContent.includes(s));
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - o, behavior: "smooth" });
}, [sel, offset]);
const smoothBy = (p, dy) => p.evaluate((d) => scrollBy({ top: d, behavior: "smooth" }), dy);

(async () => {
  const browser = await chromium.launch();

  // Warm up the dev server so no clip shows "Loading…".
  {
    const p = await browser.newPage();
    for (const u of ["/", "/?where=fruska-gora-villages&date=2026-12-06&people=3", "/roots", "/roots?place=Beo%C4%8Din", "/host/login"]) await p.goto(BASE + u, { waitUntil: "networkidle" });
    await p.goto(BASE + "/?where=fruska-gora-villages&date=2026-12-06&people=3", { waitUntil: "networkidle" });
    await p.getByRole("link", { name: /Stevan Radić/ }).first().click(); await p.waitForURL(/\/programs\//); await p.waitForLoadState("networkidle");
    await p.goto(BASE + "/roots?place=Beo%C4%8Din&lang=hu%2Cen", { waitUntil: "networkidle" });
    await p.getByRole("link", { name: "Ask Ivana" }).first().click().catch(() => {}); await p.waitForLoadState("networkidle");
    await p.close();
  }

  // Host session for clip 3, made off camera.
  const hostCtx = await browser.newContext();
  const hp = await hostCtx.newPage();
  await hp.goto(BASE + "/host/login");
  await hp.locator("input[type=email]").fill("eva.molnar@example.com");
  await hp.locator("input[type=password]").fill("demo1234");
  await Promise.all([hp.waitForURL(/\/host$/), hp.keyboard.press("Enter")]);
  for (const u of ["/host", "/host/agreed", "/host/times", "/host/profile"]) await hp.goto(BASE + u, { waitUntil: "networkidle" }).catch(() => {});
  const hostState = await hostCtx.storageState();
  await hostCtx.close();

  // ---- Clip 1: Find a local → Stevan Radić → fill the request form (no submit) ----
  await clip(browser, "gif-1-find-a-local", undefined, async (p, start) => {
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.mouse.move(640, 300);
    start();
    await pause(p, 500);
    await go(p, p.getByRole("combobox", { name: /^Where/ }));
    await pause(p, 600);
    await go(p, p.getByRole("option", { name: /Fruška Gora villages/ }));
    await p.waitForURL(/where=fruska/); await p.waitForLoadState("networkidle");
    await pause(p, 400);
    await go(p, p.getByRole("button", { name: /^When/ }));
    await pause(p, 600);
    await go(p, p.getByRole("button", { name: "Sunday 6 December 2026" }));
    await p.waitForURL(/date=2026-12-06/); await p.waitForLoadState("networkidle");
    await pause(p, 400);
    await go(p, p.getByRole("button", { name: "More people" }));
    await p.waitForURL(/people=3/); await p.waitForLoadState("networkidle");
    await pause(p, 400);
    await smoothTo(p, "Doors in", 90);
    await pause(p, 1300);
    await go(p, p.getByRole("link", { name: /Stevan Radić/ }), { wait: 400 });
    await p.waitForURL(/\/programs\//); await p.waitForLoadState("networkidle");
    await pause(p, 1000);
    await p.mouse.move(400, 500, { steps: 10 });
    for (let i = 0; i < 3; i++) { await smoothBy(p, 420); await pause(p, 700); }
    await smoothBy(p, -1400);
    await pause(p, 700);
    await go(p, p.getByRole("textbox", { name: "Your name" }));
    await slowType(p.getByRole("textbox", { name: "Your name" }), "Tom Becker");
    await go(p, p.getByRole("textbox", { name: "Email" }));
    await slowType(p.getByRole("textbox", { name: "Email" }), "tom@example.com");
    await go(p, p.getByRole("textbox", { name: "Message" }));
    await slowType(p.getByRole("textbox", { name: "Message" }), "Hi Stevan! Three of us, we'd love to taste bermet.");
    await go(p, p.getByRole("button", { name: "Request to book" }), { click: false });
    await pause(p, 1200);
  });

  // ---- Clip 2: Family village → Beočin → Ivana Šarić → start the request (no submit) ----
  await clip(browser, "gif-2-family-village", undefined, async (p, start) => {
    await p.goto(BASE + "/roots", { waitUntil: "networkidle" });
    await p.mouse.move(640, 300);
    start();
    await pause(p, 400);
    await go(p, p.getByRole("combobox", { name: /Town or village/ }), { wait: 250 });
    await pause(p, 500);
    await go(p, p.getByRole("option", { name: "Beočin" }), { wait: 250 });
    await go(p, p.getByText("Hungarian", { exact: true }), { wait: 200 });
    await go(p, p.getByText("English", { exact: true }), { wait: 200 });
    await go(p, p.getByRole("button", { name: "Find locals nearby" }), { click: false, wait: 200 });
    await Promise.all([p.waitForURL(/place=/), p.getByRole("button", { name: "Find locals nearby" }).click()]);
    await p.waitForLoadState("networkidle");
    await pause(p, 300);
    await smoothTo(p, "Locals near", 90);
    await pause(p, 900);
    await smoothTo(p, "Ivana Šarić", 200);
    await pause(p, 1000);
    await go(p, p.getByRole("link", { name: "Ask Ivana" }), { wait: 300 });
    await p.waitForURL(/\/programs\//); await p.waitForLoadState("networkidle");
    await pause(p, 800);
    await go(p, p.getByRole("textbox", { name: "Your name" }), { wait: 200 });
    await slowType(p.getByRole("textbox", { name: "Your name" }), "Lena Weber");
    await go(p, p.getByRole("textbox", { name: "Email" }), { wait: 200 });
    await slowType(p.getByRole("textbox", { name: "Email" }), "lena@example.com");
    const story = p.getByRole("textbox", { name: /What do you know/ });
    await go(p, story, { wait: 200 });
    await slowType(story, "Grandpa was born in Beočin in 1938.");
    await pause(p, 1000);
  });

  // ---- Clip 3: I'm hosting → Requests (scroll) → Agreed tours → My times → My page, 4 s each ----
  await clip(browser, "gif-3-hosting", hostState, async (p, start) => {
    await p.goto(BASE + "/host", { waitUntil: "networkidle" });
    await ready(p);
    await p.mouse.move(640, 300);
    start();
    await pause(p, 500);
    await p.mouse.move(800, 450, { steps: 8 });
    for (let i = 0; i < 3; i++) { await smoothBy(p, 450); await pause(p, 650); }
    await smoothBy(p, -5000);
    await pause(p, 500);
    for (const name of ["Agreed tours", "My times", "My page"]) {
      await go(p, p.getByRole("link", { name: new RegExp("^" + name) }).first(), { wait: 250 });
      await p.waitForLoadState("networkidle");
      await pause(p, 4000);
    }
  });

  // ---- Clip 4: Admin → Gemini's suggestions → review one (no decision) ----
  if (fs.existsSync("admin-state.json")) await clip(browser, "gif-4-gemini-admin", "admin-state.json", async (p, start) => {
    await p.goto(BASE + "/admin", { waitUntil: "networkidle" });
    await ready(p);
    await p.mouse.move(640, 300);
    start();
    await pause(p, 1200);
    await smoothTo(p, "Recent decisions", 90);
    await pause(p, 2500);
    await smoothBy(p, -3000);
    await pause(p, 500);
    await go(p, p.getByRole("link", { name: /^Verifications/ }).first());
    await p.waitForURL(/verifications/); await p.waitForLoadState("networkidle");
    await pause(p, 1500);
    await p.mouse.move(820, 330, { steps: 14 }); // over the AI suggestion and confidence columns
    await pause(p, 2000);
    await go(p, p.getByRole("row", { name: /Zoran Horvat/ }).getByRole("link", { name: "Review" }));
    await p.waitForURL(/id=/); await p.waitForLoadState("networkidle");
    await pause(p, 600);
    await smoothTo(p, "#review", 90);
    await pause(p, 2200);
    await go(p, p.getByRole("button", { name: "Approve" }), { click: false });
    await pause(p, 1800);
  });
  else if (!ONLY.length || ONLY.some((o) => "gif-4-gemini-admin".includes(o))) console.log("skip gemini: run node admin-login.js first");

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
