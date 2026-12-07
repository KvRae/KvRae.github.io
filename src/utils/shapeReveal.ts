import { SHAPES, type ShapeName } from "./shapes.ts";

/*
 * Reveals and wipes in M3 Expressive shapes instead of circles: a cookie/flower/sunny… outline that grows (or
 * shrinks) from a point while it turns, as clip-path keyframes for the Web Animations API. Every keyframe has the
 * same number of points, so the browser interpolates between them; a turn is spread over several keyframes.
 */

const POINTS = 96;
const STEPS = 18;

/** The shape's outline around (cx, cy), outer radius r, turned by rot radians */
function outline(name: ShapeName, cx: number, cy: number, r: number, rot: number) {
    const [lobes, depth] = SHAPES[name];
    let d = "";
    for (let i = 0; i < POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2;
        const rr = r * (1 - depth + depth * Math.cos(lobes * a));
        d += `${i ? "L" : "M"}${(cx + rr * Math.cos(a + rot)).toFixed(1)} ${(cy + rr * Math.sin(a + rot)).toFixed(1)}`;
    }
    return `${d}Z`;
}

/** Outer radius at which the shape's innermost edge still reaches the farthest corner from (x, y) */
export function coverRadius(name: ShapeName, x: number, y: number, w = window.innerWidth, h = window.innerHeight) {
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    return (far / (1 - 2 * SHAPES[name][1])) * 1.04;
}

interface RevealOptions {
    shape: ShapeName;
    x: number;
    y: number;
    /** Outer radius at the start and the end */
    from: number;
    to: number;
    /** How far it turns over the animation, in degrees */
    turn?: number;
    /** Cut the shape out of the element (a hole that opens or closes) instead of showing only the shape */
    hole?: { w: number; h: number };
}

/** clip-path keyframes: the shape grows or shrinks from (x, y) while turning */
export function shapeKeyframes({ shape, x, y, from, to, turn = 90, hole }: RevealOptions): Keyframe[] {
    return Array.from({ length: STEPS + 1 }, (_, i) => {
        const t = i / STEPS;
        const d = outline(shape, x, y, Math.max(from + (to - from) * t, 0.01), ((turn * (t - 1)) * Math.PI) / 180);
        return { clipPath: hole ? `path(evenodd, "M0 0H${hole.w}V${hole.h}H0Z${d}")` : `path("${d}")` };
    });
}

/** A hole in the shape opening from (x, y) until the element is gone: the view underneath shows through it */
export function revealHole(el: HTMLElement, shape: ShapeName, x: number, y: number, duration: number, easing = "cubic-bezier(0.55, 0, 0.2, 1)") {
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    return el.animate(shapeKeyframes({ shape, x, y, from: 0, to: coverRadius(shape, x, y, w, h), turn: 120, hole: { w, h } }), {
        duration,
        easing,
        fill: "forwards",
    });
}
