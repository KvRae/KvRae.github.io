import type { PointerEvent } from "react";
import { screenScale } from "./screenScale.ts";

const DRAG_THRESHOLD = 6; // px before a press becomes a drag (smaller moves stay clicks)
const FRICTION = 0.94; // momentum decay per frame
const MIN_VELOCITY = 0.02; // px/ms below which momentum stops

const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";

/** Nearest ancestors (up to root) that can scroll horizontally / vertically */
function scrollParents(from: HTMLElement, root: HTMLElement) {
    let x: HTMLElement | null = null;
    let y: HTMLElement | null = null;
    for (let node: HTMLElement | null = from; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (!x && scrolls(style.overflowX) && node.scrollWidth > node.clientWidth + 1) x = node;
        if (!y && scrolls(style.overflowY) && node.scrollHeight > node.clientHeight + 1) y = node;
        if (node === root || (x && y)) break;
    }
    return { x, y };
}

/**
 * Touch-style scrolling with a mouse: press and drag to scroll whichever way you move
 * (nested horizontal carousels included), fling for momentum. A drag never fires a click.
 * Attach as onPointerDown on the container; touch and pen keep the browser's native scrolling.
 */
export function startDragScroll(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, label, [contenteditable]")) return;

    const parents = scrollParents(target, e.currentTarget);
    if (!parents.x && !parents.y) return;
    e.preventDefault(); // no text selection or image ghost-drag while dragging

    // Scroll by the phone's own pixels when the emulator is zoomed to fit
    const scale = screenScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    let axis: "x" | "y" | null = null;
    let el: HTMLElement | null = null;
    let startScroll = 0;
    let snap = "";
    let lastPos = 0;
    let lastTime = 0;
    let velocity = 0;

    const position = (ev: globalThis.PointerEvent) => (axis === "x" ? ev.clientX : ev.clientY) / scale;
    const setScroll = (value: number) => {
        if (!el) return;
        if (axis === "x") el.scrollLeft = value;
        else el.scrollTop = value;
    };
    const getScroll = () => (el ? (axis === "x" ? el.scrollLeft : el.scrollTop) : 0);

    const onMove = (ev: globalThis.PointerEvent) => {
        if (!axis) {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
            const horizontal = Math.abs(dx) > Math.abs(dy);
            axis = horizontal ? (parents.x ? "x" : parents.y ? "y" : null) : parents.y ? "y" : parents.x ? "x" : null;
            if (!axis) return;
            el = axis === "x" ? parents.x : parents.y;
            if (!el) return;
            startScroll = getScroll();
            // Snapping fights a manual drag: pause it, the browser re-snaps when it's restored
            snap = el.style.scrollSnapType;
            el.style.scrollSnapType = "none";
            el.style.scrollBehavior = "auto";
            document.documentElement.classList.add("drag-scrolling");
            lastPos = position(ev);
            lastTime = ev.timeStamp;
        }
        const pos = position(ev);
        const start = (axis === "x" ? startX : startY) / scale;
        setScroll(startScroll - (pos - start));
        const dt = ev.timeStamp - lastTime;
        if (dt > 0) velocity = 0.8 * ((lastPos - pos) / dt) + 0.2 * velocity;
        lastPos = pos;
        lastTime = ev.timeStamp;
    };

    const restore = () => {
        if (!el) return;
        el.style.scrollSnapType = snap;
        el.style.scrollBehavior = "";
    };

    const onUp = (ev: globalThis.PointerEvent) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        document.documentElement.classList.remove("drag-scrolling");
        if (!axis || !el) return;

        // The click that follows a drag must not press whatever is under the cursor
        const swallow = (click: MouseEvent) => {
            click.stopPropagation();
            click.preventDefault();
        };
        window.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);

        // Fling: keep scrolling with decaying velocity (unless the pointer had stopped)
        if (ev.timeStamp - lastTime > 80 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) velocity = 0;
        let previous = performance.now();
        const step = (now: number) => {
            const dt = Math.min(now - previous, 32);
            previous = now;
            if (Math.abs(velocity) < MIN_VELOCITY) return restore();
            const before = getScroll();
            setScroll(before + velocity * dt);
            if (getScroll() === before) return restore(); // hit an edge
            velocity *= Math.pow(FRICTION, dt / 16);
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
}
