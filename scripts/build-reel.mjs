// Records the intro reel (src/reel) to public/intro.mp4: 1920×1080, H.264 video with an AAC soundtrack.
// `npm run reel`. It starts Vite, opens index.html?reel-export in headless Chrome, seeks the reel frame by frame,
// screenshots each frame and has Chrome's own encoder (WebCodecs) build the MP4, so it needs nothing but Chrome
// (CHROME_PATH to override).
// Chrome on Linux can only encode the soundtrack as Opus, which many players can't play inside an MP4 (QuickTime,
// Safari on Mac and iPhone, phone galleries, LinkedIn and WhatsApp uploads: the video plays silent). So the
// soundtrack is then converted to AAC with ffmpeg if it's installed, else GStreamer (gst-launch-1.0 with avenc_aac);
// the video is copied as is. With neither, the Opus file is kept and a warning says so.
//
// Options:
//   --fps 30            frame rate
//   --bitrate 4         video bitrate in Mbit/s
//   --mute              no soundtrack
//   --out path          output file (default public/intro.mp4)
//   --stills 1,4.5,12   only save those moments (seconds) as PNGs in --stills-dir (default .reel-stills/), to check
//                       frames without encoding
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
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
const fps = Number(opt("fps", 30));
const bitrate = Number(opt("bitrate", 4)) * 1e6;
const audio = !args.includes("--mute");
const out = resolve(root, opt("out", "public/intro.mp4"));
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
    "--window-size=1920,1080",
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

    await page("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await page("Page.enable");
    await page("Page.navigate", { url: `${base}?reel-export` });
    // Wait for the export page, then for its pictures and fonts
    for (let i = 0; i < 300 && !(await evaluate("!!window.__reel")); i++) await new Promise((r) => setTimeout(r, 100));
    await evaluate("window.__reel.ready");
    // The fonts come from Google Fonts: a slow load must not slip a fallback font into the frames
    const fontsOk = `["400", "600", "700", "800"].every((w) => document.fonts.check(w + ' 64px "Bricolage Grotesque"'))`;
    for (let i = 0; i < 100 && !(await evaluate(fontsOk)); i++) {
        await evaluate(`Promise.all(["400", "600", "700", "800"].map((w) => document.fonts.load(w + ' 64px "Bricolage Grotesque"'))).catch(() => 0)`);
        await new Promise((r) => setTimeout(r, 200));
    }
    if (!(await evaluate(fontsOk))) throw new Error("Bricolage Grotesque didn't load; check the network and run again");
    const duration = await evaluate("window.__reel.duration");

    const shot = async (format) => (await page("Page.captureScreenshot", { format, quality: format === "jpeg" ? 94 : undefined, optimizeForSpeed: true })).data;

    if (stills) {
        mkdirSync(stillsDir, { recursive: true });
        for (const t of stills) {
            await evaluate(`window.__reel.seek(${t})`);
            const file = join(stillsDir, `reel-${String(t).replace(".", "_")}s.png`);
            writeFileSync(file, Buffer.from(await shot("png"), "base64"));
            console.log(`Wrote ${file}`);
        }
    } else {
        const frames = Math.ceil(duration * fps);
        await evaluate(`window.__enc.start(${fps}, ${bitrate}, ${audio})`);
        const began = Date.now();
        for (let i = 0; i < frames; i++) {
            await evaluate(`window.__reel.seek(${i / fps})`);
            await evaluate(`window.__enc.add("${await shot("jpeg")}", ${i})`);
            if (i % fps === 0 || i === frames - 1) process.stdout.write(`\rFrame ${i + 1}/${frames} (${Math.round(((i + 1) / frames) * 100)}%)`);
        }
        const chunks = await evaluate("window.__enc.finish()");
        let b64 = "";
        for (let i = 0; i < chunks; i++) b64 += await evaluate(`window.__enc.chunk(${i})`);
        const bytes = Buffer.from(b64, "base64");
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, bytes);
        if (audio) toAac(out);
        console.log(`\nWrote ${out} (${(bytes.length / 1e6).toFixed(1)} MB, ${duration.toFixed(1)} s, ${Math.round((Date.now() - began) / 1000)} s to render)`);
    }
} finally {
    await cleanup();
}

/** Converts the MP4's Opus soundtrack to AAC in place (see the note at the top); the video is copied untouched */
function toAac(file) {
    const tmp = `${file}.aac.mp4`;
    const has = (cmd, args) => {
        try {
            execFileSync(cmd, args, { stdio: "pipe" });
            return true;
        } catch {
            return false;
        }
    };
    try {
        if (has("ffmpeg", ["-version"])) {
            execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], { stdio: "inherit" });
        } else if (has("gst-inspect-1.0", ["avenc_aac"])) {
            execFileSync(
                "gst-launch-1.0",
                ["-q", "filesrc", `location=${file}`, "!", "qtdemux", "name=d",
                    "d.video_0", "!", "queue", "!", "h264parse", "!", "mp4mux", "name=m", "faststart=true", "!", "filesink", `location=${tmp}`,
                    "d.audio_0", "!", "queue", "!", "opusparse", "!", "opusdec", "!", "audioconvert", "!", "audioresample", "!", "audio/x-raw,rate=48000,channels=2",
                    "!", "avenc_aac", "bitrate=192000", "!", "aacparse", "!", "queue", "!", "m."],
                { stdio: "inherit" },
            );
        } else {
            console.warn("\nNo ffmpeg or GStreamer AAC encoder found: the soundtrack stays Opus, which some players can't play.");
            return;
        }
        renameSync(tmp, file);
        console.log("\nSoundtrack converted to AAC.");
    } catch (e) {
        rmSync(tmp, { force: true });
        console.warn(`\nCouldn't convert the soundtrack to AAC (${e.message}); keeping Opus.`);
    }
}
