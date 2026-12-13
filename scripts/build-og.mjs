// Builds public/og.png (1200×630), the link-preview image for LinkedIn, X, Slack, WhatsApp…, from src/data.
// Screenshots an HTML card with headless Chrome: `npm run og`. Set CHROME_PATH if Chrome isn't found.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => JSON.parse(readFileSync(join(root, "src/data", name), "utf8"));
const about = read("about.json");
const experience = read("experience.json");
const projects = read("projects.json");
const { homepage } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const years = new Date().getFullYear() - Math.min(...experience.map((e) => +e.period.match(/\d{4}/)[0]));
const photo = pathToFileURL(join(root, "public", about.photo.replace(/^\//, ""))).href;
const tags = ["Kotlin", "Jetpack Compose", "Kotlin Multiplatform", "Offline-first", "Real-time"];

const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&display=swap" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { font-family: "Bricolage Grotesque", sans-serif; background: #15130a; color: #efe8d2; display: flex; align-items: center; gap: 64px; padding: 0 80px; position: relative; }
  .blob { position: absolute; border-radius: 42% 58% 61% 39% / 45% 42% 58% 55%; background: #f4ce14; opacity: .08; }
  .photo { flex: none; width: 360px; height: 360px; border-radius: 44% 56% 52% 48% / 50% 46% 54% 50%; overflow: hidden; background: #f4ce14; box-shadow: 0 0 0 10px #2c2810; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .alias { color: #f4ce14; font-weight: 700; font-size: 26px; letter-spacing: .04em; }
  h1 { font-size: 72px; font-weight: 800; line-height: 1.02; margin: 8px 0 16px; color: #fff; }
  .role { font-size: 32px; font-weight: 700; color: #f4ce14; }
  .where { font-size: 22px; margin-top: 10px; color: #cfc6ad; }
  .tags { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 30px; }
  .tags span { font-size: 19px; font-weight: 700; padding: 8px 16px; border-radius: 999px; background: #2c2810; color: #f4ce14; }
  .url { position: absolute; right: 80px; bottom: 36px; font-size: 22px; font-weight: 700; color: #cfc6ad; }
</style></head><body>
  <div class="blob" style="width:520px;height:520px;right:-160px;top:-200px"></div>
  <div class="blob" style="width:300px;height:300px;left:-120px;bottom:-140px"></div>
  <div class="photo"><img src="${photo}"></div>
  <div>
    <div class="alias">${esc(about.alias)}</div>
    <h1>${esc(about.fullName.trim())}</h1>
    <div class="role">Android Engineer</div>
    <div class="where">${esc(about.location)} · ${years}+ years · ${projects.length} apps</div>
    <div class="tags">${tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
  </div>
  <div class="url">${esc(homepage.replace(/^https?:\/\//, ""))}</div>
</body></html>`;

const chrome = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((p) => p && existsSync(p));
if (!chrome) {
    console.error("Chrome/Chromium not found. Set CHROME_PATH to its executable.");
    process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "og-"));
const htmlPath = join(work, "og.html");
const out = join(root, "public", "og.png");
writeFileSync(htmlPath, html);
try {
    execFileSync(
        chrome,
        [
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--allow-file-access-from-files",
            "--window-size=1200,630",
            "--virtual-time-budget=8000", // let the web font load
            `--user-data-dir=${join(work, "profile")}`,
            `--screenshot=${out}`,
            pathToFileURL(htmlPath).href,
        ],
        { stdio: ["ignore", "ignore", "pipe"] }
    );
    console.log(`Wrote ${out}`);
} finally {
    rmSync(work, { recursive: true, force: true });
}
