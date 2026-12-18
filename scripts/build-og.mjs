// Builds public/og.png (1200×630), the link-preview image for LinkedIn, X, Slack, WhatsApp…, from src/data.
// Screenshots an HTML card with headless Chrome: `npm run og`. Set CHROME_PATH if Chrome isn't found.
// Through the DevTools protocol with an exact 1200×630 viewport: Chrome's --screenshot flag renders a shorter page
// than its window (browser UI height), which cut the card off and pushed it off-centre.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => JSON.parse(readFileSync(join(root, "src/data", name), "utf8"));
const about = read("about.json");
const projects = read("projects.json");
const { homepage } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Whole years since about.careerStart ("Jul 2023"), as yearsOfExperience in utils/content.ts
const years = (() => {
    const [mon, year] = about.careerStart.split(" ");
    const startMonth = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(mon.slice(0, 3)) / 3;
    const now = new Date();
    return Math.max(1, Math.floor(((now.getFullYear() - Number(year)) * 12 + now.getMonth() - startMonth) / 12));
})();
const photo = pathToFileURL(join(root, "public", about.photo.replace(/^\//, ""))).href;
// The site's easter eggs, counted from the achievements list (one per egg)
const eggs = (readFileSync(join(root, "src/utils/achievements.ts"), "utf8").match(/^\s*\{ id: "/gm) ?? []).length;
const trophy = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>`;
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
  .eggs { display: inline-flex; align-items: center; gap: 10px; margin-top: 22px; padding: 10px 20px 10px 12px; border-radius: 999px; background: #f4ce14; color: #15130a; font-size: 21px; font-weight: 800; }
  .eggs i { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 42% 58% 55% 45% / 50% 44% 56% 50%; background: #15130a; color: #f4ce14; font-style: normal; }
  .eggs small { font-size: 18px; font-weight: 600; opacity: .75; }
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
    ${eggs ? `<div class="eggs"><i>${trophy}</i>${eggs} hidden easter eggs <small>· can you find them all?</small></div>` : ""}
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

/** A tiny Chrome DevTools Protocol client over the browser's WebSocket (Node 22 has WebSocket built in) */
async function connect(url) {
    const ws = new WebSocket(url);
    await new Promise((ok, fail) => {
        ws.onopen = ok;
        ws.onerror = () => fail(new Error("Could not connect to Chrome"));
    });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        const p = pending.get(msg.id);
        if (!p) return;
        pending.delete(msg.id);
        if (msg.error) p.fail(new Error(`${p.method}: ${msg.error.message}`));
        else p.ok(msg.result);
    };
    const send = (method, params = {}, sessionId) =>
        new Promise((ok, fail) => {
            const msgId = ++id;
            pending.set(msgId, { ok, fail, method });
            ws.send(JSON.stringify({ id: msgId, method, params, sessionId }));
        });
    return { send, close: () => ws.close() };
}

const work = mkdtempSync(join(tmpdir(), "og-"));
const htmlPath = join(work, "og.html");
const out = join(root, "public", "og.png");
writeFileSync(htmlPath, html);

const browser = spawn(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    "--remote-debugging-port=0",
    `--user-data-dir=${join(work, "profile")}`,
    "about:blank",
]);
let cdp;
try {
    const wsUrl = await new Promise((ok, fail) => {
        let log = "";
        browser.stderr.on("data", (d) => {
            log += d;
            const m = log.match(/DevTools listening on (ws:\/\/\S+)/);
            if (m) ok(m[1]);
        });
        browser.on("exit", () => fail(new Error(`Chrome exited:\n${log}`)));
    });
    cdp = await connect(wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => cdp.send(method, params, sessionId);
    await page("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    await page("Page.enable");
    await page("Page.navigate", { url: pathToFileURL(htmlPath).href });
    // Wait for the web font and the photo; a fallback font must not end up in the picture
    const ready = `document.readyState === "complete" && [...document.images].every((i) => i.complete) && document.fonts.check('800 72px "Bricolage Grotesque"')`;
    let ok = false;
    for (let i = 0; i < 150 && !ok; i++) {
        await new Promise((r) => setTimeout(r, 100));
        const r = await page("Runtime.evaluate", { expression: `document.fonts.ready.then(() => ${ready})`, awaitPromise: true, returnByValue: true });
        ok = r.result.value === true;
    }
    if (!ok) throw new Error("The font or the photo didn't load; check the network and run again");
    const shot = await page("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
    writeFileSync(out, Buffer.from(shot.data, "base64"));
    console.log(`Wrote ${out}`);
} finally {
    cdp?.close();
    const exited = new Promise((r) => browser.once("exit", r));
    browser.kill();
    await exited;
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
