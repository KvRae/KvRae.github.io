// Records the LinkedIn teaser (src/reel/teaser.tsx) to a looping GIF: `npm run teaser`. Like build-reel.mjs it starts
// Vite, opens index.html?teaser-export in headless Chrome and seeks it frame by frame; the GIF is encoded in the page.
// Options: --fps 20, --size 720 (pixels, square), --out linkedin-teaser.gif, --stills 1,4.5 (PNGs only, in .reel-stills/)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : fallback;
};
const fps = Number(opt("fps", 20));
const size = Number(opt("size", 720));
const out = resolve(root, opt("out", "linkedin-teaser.gif"));
const stills = opt("stills")?.split(",").map(Number);
const stillsDir = resolve(root, opt("stills-dir", ".reel-stills"));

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

const work = mkdtempSync(join(tmpdir(), "reel-"));
// No hot reload or file watching: an edit made while it renders must not reload the page mid-export
const server = await createServer({ root, logLevel: "error", server: { port: 0, strictPort: false, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];

const browser = spawn(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--mute-audio",
    "--remote-debugging-port=0",
    `--user-data-dir=${join(work, "profile")}`,
    "--window-size=1080,1080",
    "about:blank",
]);
const wsUrl = await new Promise((ok, fail) => {
    let log = "";
    browser.stderr.on("data", (d) => {
        log += d;
        const m = log.match(/DevTools listening on (ws:\/\/\S+)/);
        if (m) ok(m[1]);
    });
    browser.on("exit", () => fail(new Error(`Chrome exited:\n${log}`)));
});

const cdp = await connect(wsUrl);
const cleanup = async () => {
    cdp.close();
    const exited = new Promise((r) => browser.once("exit", r));
    browser.kill();
    await exited;
    await server.close();
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};

try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => cdp.send(method, params, sessionId);
    const evaluate = async (expression) => {
        const r = await page("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
    };
    await page("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false });
    await page("Page.enable");
    await page("Page.navigate", { url: `${base}?teaser-export` });
    for (let i = 0; i < 300 && !(await evaluate("!!window.__teaser")); i++) await new Promise((r) => setTimeout(r, 100));
    await evaluate("window.__teaser.ready");
    const fontsOk = `["400", "600", "700", "800"].every((w) => document.fonts.check(w + ' 64px "Bricolage Grotesque"'))`;
    for (let i = 0; i < 100 && !(await evaluate(fontsOk)); i++) await new Promise((r) => setTimeout(r, 200));
    if (!(await evaluate(fontsOk))) throw new Error("Bricolage Grotesque didn't load; check the network and run again");
    const duration = await evaluate("window.__teaser.duration");
    const shot = async () => (await page("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data;

    if (stills) {
        mkdirSync(stillsDir, { recursive: true });
        for (const t of stills) {
            await evaluate(`window.__teaser.seek(${t})`);
            const file = join(stillsDir, `teaser-${String(t).replace(".", "_")}s.png`);
            writeFileSync(file, Buffer.from(await shot(), "base64"));
            console.log(`Wrote ${file}`);
        }
    } else {
        const frames = Math.round(duration * fps);
        await evaluate(`window.__gif.start(${size}, ${Math.round(1000 / fps)})`);
        for (let i = 0; i < frames; i++) {
            await evaluate(`window.__teaser.seek(${i / fps})`);
            // The last frame holds a moment before the loop starts again
            await evaluate(`window.__gif.add("${await shot()}", ${i === frames - 1 ? 1500 : "undefined"})`);
            if (i % fps === 0 || i === frames - 1) process.stdout.write(`\rFrame ${i + 1}/${frames}`);
        }
        const chunks = await evaluate("window.__gif.finish()");
        let b64 = "";
        for (let i = 0; i < chunks; i++) b64 += await evaluate(`window.__gif.chunk(${i})`);
        const bytes = Buffer.from(b64, "base64");
        writeFileSync(out, bytes);
        console.log(`\nWrote ${out} (${(bytes.length / 1e6).toFixed(1)} MB, ${size}×${size}, ${duration.toFixed(1)} s)`);
    }
} finally {
    await cleanup();
}
