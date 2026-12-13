import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { REEL_DURATION, REEL_H, REEL_W } from "./scenes.tsx";
import { ReelStage } from "./ReelStage.tsx";
import { preloadReel } from "./preload.ts";
import { renderReelAudio } from "./sound.ts";

/*
 * The page scripts/build-reel.mjs drives (index.html?reel-export, never linked from the site): the reel at its full
 * 1920×1080, seeked frame by frame from outside, plus an H.264 encoder (WebCodecs) and MP4 muxer the script feeds
 * with the screenshots it takes, so the export needs nothing but Chrome. The soundtrack is rendered offline from the
 * same timeline (sound.ts) and muxed as Opus: Chrome on Linux has no AAC encoder.
 */

declare global {
    interface Window {
        __reel?: { duration: number; ready: Promise<void>; seek: (t: number) => Promise<void> };
        __enc?: {
            start: (fps: number, bitrate: number, audio: boolean) => Promise<void>;
            add: (jpegBase64: string, index: number) => Promise<void>;
            /** Finishes the file; returns how many base64 chunks it is */
            finish: () => Promise<number>;
            chunk: (i: number) => string;
        };
    }
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const CHUNK = 1 << 20;

function installEncoder() {
    let fps = 30;
    let muxer: Muxer<ArrayBufferTarget> | null = null;
    let encoder: VideoEncoder | null = null;
    let failure: unknown = null;
    let out = "";
    window.__enc = {
        async start(rate, bitrate, audio) {
            fps = rate;
            const sampleRate = 48000;
            muxer = new Muxer({
                target: new ArrayBufferTarget(),
                video: { codec: "avc", width: REEL_W, height: REEL_H, frameRate: fps },
                audio: audio ? { codec: "opus", numberOfChannels: 2, sampleRate } : undefined,
                fastStart: "in-memory",
            });
            if (audio) {
                // The whole soundtrack first, in 100 ms blocks
                const buffer = await renderReelAudio(sampleRate);
                const audioEncoder = new AudioEncoder({ output: (chunk, meta) => muxer!.addAudioChunk(chunk, meta), error: (e) => (failure = e) });
                audioEncoder.configure({ codec: "opus", sampleRate, numberOfChannels: 2, bitrate: 160_000 });
                const block = sampleRate / 10;
                const left = buffer.getChannelData(0);
                const right = buffer.getChannelData(1);
                for (let i = 0; i < buffer.length; i += block) {
                    const frames = Math.min(block, buffer.length - i);
                    const data = new Float32Array(frames * 2);
                    data.set(left.subarray(i, i + frames), 0);
                    data.set(right.subarray(i, i + frames), frames);
                    const chunk = new AudioData({ format: "f32-planar", sampleRate, numberOfFrames: frames, numberOfChannels: 2, timestamp: Math.round((i / sampleRate) * 1e6), data });
                    audioEncoder.encode(chunk);
                    chunk.close();
                }
                await audioEncoder.flush();
                if (failure) throw failure;
            }
            encoder = new VideoEncoder({ output: (chunk, meta) => muxer!.addVideoChunk(chunk, meta), error: (e) => (failure = e) });
            encoder.configure({ codec: "avc1.640028", width: REEL_W, height: REEL_H, bitrate, framerate: fps, latencyMode: "quality" });
        },
        async add(jpeg, index) {
            if (failure) throw failure;
            const blob = await (await fetch(`data:image/jpeg;base64,${jpeg}`)).blob();
            const bitmap = await createImageBitmap(blob);
            const frame = new VideoFrame(bitmap, { timestamp: Math.round((index * 1e6) / fps), duration: Math.round(1e6 / fps) });
            encoder!.encode(frame, { keyFrame: index % (fps * 2) === 0 });
            frame.close();
            bitmap.close();
            while (encoder!.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 2));
        },
        async finish() {
            await encoder!.flush();
            if (failure) throw failure;
            muxer!.finalize();
            const bytes = new Uint8Array(muxer!.target.buffer);
            let binary = "";
            for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            out = btoa(binary);
            return Math.ceil(out.length / CHUNK);
        },
        chunk: (i) => out.slice(i * CHUNK, (i + 1) * CHUNK),
    };
}

export default function ReelExport() {
    const [t, setT] = useState(0);
    useEffect(() => {
        document.documentElement.style.background = "#000";
        document.body.style.margin = "0";
        installEncoder();
        window.__reel = {
            duration: REEL_DURATION,
            ready: preloadReel().then(nextFrame),
            seek: async (time) => {
                flushSync(() => setT(time));
                await nextFrame();
            },
        };
    }, []);
    return <ReelStage t={t} />;
}
