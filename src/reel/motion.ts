import type { CSSProperties } from "react";
import { SHAPES, type ShapeName } from "../utils/shapes.ts";

/*
 * Motion for the intro reel. Every frame is a pure function of the time t (seconds), never a CSS animation, so the
 * player can scrub and the MP4 export (scripts/build-reel.mjs) can render any frame exactly.
 */

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Progress of a step that starts at `at` and lasts `dur` seconds, 0 → 1 */
export const prog = (t: number, at: number, dur: number) => clamp01((t - at) / dur);

/** CSS cubic-bezier as a function (Newton steps on x, then y) */
function bezier(x1: number, y1: number, x2: number, y2: number) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (s: number) => ((ax * s + bx) * s + cx) * s;
    const sy = (s: number) => ((ay * s + by) * s + cy) * s;
    const dx = (s: number) => (3 * ax * s + 2 * bx) * s + cx;
    return (x: number) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let s = x;
        for (let i = 0; i < 8; i++) {
            const d = dx(s);
            if (Math.abs(d) < 1e-6) break;
            s -= (sx(s) - x) / d;
        }
        return sy(clamp01(s));
    };
}

/** M3 motion curves */
export const ease = {
    /** Emphasized: most movements */
    emph: bezier(0.2, 0, 0, 1),
    /** Emphasized decelerate: things entering */
    in: bezier(0.05, 0.7, 0.1, 1),
    /** Emphasized accelerate: things leaving */
    out: bezier(0.3, 0, 0.8, 0.15),
    std: bezier(0.2, 0, 0, 1),
};

/** A springy 0 → 1 with a small overshoot (M3 Expressive spatial spring) */
export const spring = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(x * Math.PI * 2.3));

/** Rise in: fades and slides up into place */
export const rise = (t: number, at: number, dur = 0.7, dist = 50): CSSProperties => {
    const k = ease.in(prog(t, at, dur));
    return { opacity: clamp01(k * 1.6), transform: `translateY(${(1 - k) * dist}px)` };
};

/** Pop in: scales up from nothing with a spring */
export const pop = (t: number, at: number, dur = 0.9): CSSProperties => {
    const k = spring(prog(t, at, dur));
    return { opacity: clamp01(prog(t, at, 0.15)), transform: `scale(${k})` };
};

/** Fade and sink out from `at` */
export const leave = (t: number, at: number, dur = 0.45, dist = -40): CSSProperties | null => {
    if (t <= at) return null;
    const k = ease.out(prog(t, at, dur));
    return { opacity: 1 - k, transform: `translateY(${k * dist}px)` };
};

/** Stable pseudo-random number in [0, 1) for a seed (frames must render the same every time) */
export const rand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

/**
 * An M3 Expressive shape around (cx, cy) with radius r, turned by `turn` degrees, as a CSS clip-path: the reveals
 * between scenes are shapes, never circles (like every reveal on the site).
 */
export function shapeClip(name: ShapeName, cx: number, cy: number, r: number, turn = 0) {
    const [lobes, depth] = SHAPES[name];
    const rot = (turn * Math.PI) / 180;
    const pts: string[] = [];
    for (let i = 0; i < 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const rr = r * (1 - depth + depth * Math.cos(lobes * a));
        pts.push(`${(cx + rr * Math.cos(a + rot)).toFixed(1)} ${(cy + rr * Math.sin(a + rot)).toFixed(1)}`);
    }
    return `path("M${pts.join("L")}Z")`;
}

/** "0:07" */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
