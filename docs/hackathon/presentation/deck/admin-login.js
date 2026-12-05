// Opens a visible browser at the admin login. Log in yourself; the session is saved to admin-state.json for record.js.
// Run: node admin-login.js   (delete admin-state.json after recording)
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || "C:/hackathon/tools/ms-playwright";
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: false });
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto("http://localhost:3000/admin/login");
  console.log("Log in in the browser window (5 minutes)...");
  await p.waitForURL(/\/admin(\/?|\/verifications.*)$/, { timeout: 300_000 });
  await ctx.storageState({ path: require("path").join(__dirname, "admin-state.json") });
  console.log("Saved admin-state.json");
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
