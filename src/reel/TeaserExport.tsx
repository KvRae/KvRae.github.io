import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { applyPalette, GIFEncoder, quantize } from "gifenc";
import { asset } from "../utils/content.ts";
import { preloadReel } from "./preload.ts";
import { APPS } from "./script.ts";
import { TEASER_DURATION, TeaserStage } from "./teaser.tsx";

/*
 * The page scripts/build-teaser.mjs drives (index.html?teaser-export, never linked from the site): the teaser at
 * 1080×1080, seeked frame by frame from outside, plus a GIF encoder (gifenc) fed with the screenshots, scaled down.
 */

declare global {
    interface Window {
        __teaser?: { duration: number; ready: Promise<void>; seek: (t: number) => Promise<void> };
        __gif?: {
            start: (size: number, delayMs: number) => void;
            add: (pngBase64: string, holdMs?: number) => Promise<void>;
            finish: () => number;
            chunk: (i: number) => string;
        };
    }
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const CHUNK = 1 << 20;

function installEncoder() {
    let gif: ReturnType<typeof GIFEncoder> | null = null;
    let canvas: HTMLCanvasElement;
    let ctx: CanvasRenderingContext2D;
    let size = 720;
    let delay = 50;
    let out = "";
    window.__gif = {
        start(s, d) {
            size = s;
            delay = d;
            canvas = document.createElement("canvas");
            canvas.width = canvas.height = size;
            ctx = canvas.getContext("2d", { willReadFrequently: true })!;
            ctx.imageSmoothingQuality = "high";
            gif = GIFEncoder();
        },
        async add(png, holdMs) {
            const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
            const bitmap = await createImageBitmap(blob, { resizeWidth: size, resizeHeight: size, resizeQuality: "high" });
            ctx.drawImage(bitmap, 0, 0);
            bitmap.close();
            const { data } = ctx.getImageData(0, 0, size, size);
            const palette = quantize(data, 256);
            gif!.writeFrame(applyPalette(data, palette), size, size, { palette, delay: holdMs ?? delay, repeat: 0 });
        },
        finish() {
            gif!.finish();
            const bytes = gif!.bytes();
            let binary = "";
            for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            out = btoa(binary);
            return Math.ceil(out.length / CHUNK);
        },
        chunk: (i) => out.slice(i * CHUNK, (i + 1) * CHUNK),
    };
}

export default function TeaserExport() {
    const [t, setT] = useState(0);
    useEffect(() => {
        document.documentElement.style.background = "#000";
        document.body.style.margin = "0";
        installEncoder();
        const shots = APPS.flatMap((a) => a.screens).map((src) => {
            const img = new Image();
            img.src = asset(src);
            return img.decode().catch(() => undefined);
        });
        window.__teaser = {
            duration: TEASER_DURATION,
            ready: Promise.all([preloadReel(), ...shots]).then(nextFrame),
            seek: async (time) => {
                flushSync(() => setT(time));
                await nextFrame();
            },
        };
    }, []);
    return <TeaserStage t={t} />;
}
