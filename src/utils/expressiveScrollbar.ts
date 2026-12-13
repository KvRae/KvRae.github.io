import { type RefObject, useEffect, useRef } from "react";
import { shapePath } from "./shapes.ts";
import { playBoing, playPop, playTick } from "./sfx.ts";

/**
 * An M3 Expressive scrollbar drawn over a scroll container, replacing its native one (mouse and trackpad only; touch
 * keeps the system's overlay scrollbar). Native scrollbars can't animate or change shape, so this is its own layer:
 *
 * - The pill follows the scroll on a spring. Its trailing end lags behind, so it stretches the faster you scroll and
 *   snaps back like jelly when you stop.
 * - At speed its sides ripple into a travelling wave, like the M3 Expressive wavy progress indicator.
 * - Pushing past the top or the bottom squashes it against the end (rubber band).
 * - At rest it slims to a hairline; it widens near the mouse and while scrolling or dragged.
 * - Dragging it shows a fast-scroll bubble with a turning cookie shape and a label (a section, a line number).
 * - Clicking the track glides there.
 * - Sounds (utils/sfx.ts): a pop on a grab or track click, a tick per section or line while dragging, a boing at the ends.
 *
 * Everything is written straight to its own DOM in a requestAnimationFrame loop that only runs while something moves;
 * scroll events just wake the loop (the scroller's scrollTop is read in the frame, nothing is written to the scroller).
 * With reduced motion the pill tracks the scroll directly, without stretch, waves or squash.
 */

export type ScrollbarTone = "gold" | "primary";

interface Options {
    tone: ScrollbarTone;
    /** The fast-scroll bubble's text while dragging (or after a track click) */
    label?: (scroller: HTMLElement, ratio: number) => string;
    /** Inset of the track from the scroller's top and bottom, px */
    inset?: number;
}

const RAIL = 18; // hit area width at the right edge
const MIN_THUMB = 36;
const IDLE_MS = 1300;
const WIDTH = { idle: 3.5, active: 6, hover: 10, drag: 12 };

const finePointer = () => window.matchMedia("(any-pointer: fine)").matches;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A vertical pill from y0 to y1 centred on cx, width w, its long sides rippling by amp with a travelling phase */
function pillPath(cx: number, y0: number, y1: number, w: number, amp: number, phase: number) {
    const r = w / 2;
    const top = y0 + r;
    const bottom = Math.max(top, y1 - r);
    const step = 3;
    const wave = (y: number) => (amp ? amp * Math.sin(y * 0.32 + phase) * Math.min(1, (y - top) / 10, (bottom - y) / 10) : 0);
    let d = `M ${cx + r} ${top}`;
    for (let y = top; y <= bottom; y += step) d += ` L ${(cx + r + wave(y)).toFixed(2)} ${y.toFixed(2)}`;
    d += ` L ${cx + r} ${bottom} A ${r} ${r} 0 0 1 ${cx - r} ${bottom}`;
    for (let y = bottom; y >= top; y -= step) d += ` L ${(cx - r + wave(y)).toFixed(2)} ${y.toFixed(2)}`;
    d += ` L ${cx - r} ${top} A ${r} ${r} 0 0 1 ${cx + r} ${top} Z`;
    return d;
}

export function useExpressiveScrollbar(ref: RefObject<HTMLElement | null>, { tone, label, inset = 4 }: Options) {
    // The label can change every render; the effect reads the latest through this ref
    const labelRef = useRef(label);
    useEffect(() => {
        labelRef.current = label;
    });

    useEffect(() => {
        const el = ref.current;
        const parent = el?.parentElement;
        if (!el || !parent || !finePointer()) return;
        const calm = reduced();

        el.classList.add("xs-host");
        const parentWasStatic = getComputedStyle(parent).position === "static";
        if (parentWasStatic) parent.style.position = "relative";

        // DOM: a rail at the scroller's right edge with a hairline track, the pill (SVG) and the fast-scroll bubble
        const rail = document.createElement("div");
        rail.className = "xs-rail cursor-grab";
        rail.dataset.tone = tone;
        rail.setAttribute("aria-hidden", "true");
        rail.innerHTML =
            `<span class="xs-track"></span>` +
            `<svg class="xs-svg" width="${RAIL}" height="0"><path class="xs-thumb"/></svg>` +
            `<span class="xs-bubble"><svg class="xs-bubble-shape" viewBox="0 0 200 200"><path d="${shapePath("cookie9")}"/></svg><span class="xs-bubble-text"></span></span>`;
        parent.appendChild(rail);
        const svg = rail.querySelector("svg.xs-svg") as SVGSVGElement;
        const thumb = rail.querySelector(".xs-thumb") as SVGPathElement;
        const bubble = rail.querySelector(".xs-bubble") as HTMLElement;
        const bubbleShape = rail.querySelector(".xs-bubble-shape") as SVGSVGElement;
        const bubbleText = rail.querySelector(".xs-bubble-text") as HTMLElement;

        // Motion state
        let raf = 0;
        let lead = -1; // where the pill's leading end belongs (px in the track)
        let trail = -1; // the lagging end, on a softer spring
        let trailV = 0;
        let width: number = WIDTH.idle;
        let widthV = 0;
        let amp = 0;
        let phase = 0;
        let squash = 0; // + pushes against the bottom, - against the top
        let lastScroll = el.scrollTop;
        let speed = 0;
        let lastActive = 0;
        let hover = false;
        let drag: { offset: number; id: number } | null = null;
        let bubbleUntil = 0;
        let glide: { from: number; to: number; start: number } | null = null;
        let lastLabel = "";
        let lastBoing = 0;

        const geometry = () => {
            const h = el.offsetHeight;
            const track = Math.max(0, h - inset * 2);
            const max = Math.max(0, el.scrollHeight - el.clientHeight);
            const len = max ? Math.max(MIN_THUMB, (track * el.clientHeight) / el.scrollHeight) : track;
            return { h, track, max, len };
        };

        const place = () => {
            rail.style.top = `${el.offsetTop}px`;
            rail.style.left = `${el.offsetLeft + el.offsetWidth - RAIL}px`;
            rail.style.height = `${el.offsetHeight}px`;
            svg.setAttribute("height", String(el.offsetHeight));
        };

        const frame = (now: number) => {
            raf = 0;
            const { track, max, len } = geometry();
            rail.classList.toggle("xs-none", max < 2);
            if (max < 2) return;

            // A track click glides the scroller (emphasized decelerate, 520 ms)
            if (glide) {
                const t = Math.min(1, (now - glide.start) / 520);
                const e = 1 - Math.pow(1 - t, 4);
                el.scrollTop = glide.from + (glide.to - glide.from) * e;
                if (t >= 1) glide = null;
            }

            const top = el.scrollTop;
            const delta = top - lastScroll;
            lastScroll = top;
            if (delta) lastActive = now;
            speed += (Math.abs(delta) - speed) * 0.25;

            lead = max ? ((track - len) * top) / max : 0;
            if (trail < 0 || calm) trail = lead;
            // The trailing end: an underdamped spring, so it lags while moving and wobbles once when it stops
            if (!calm) {
                trailV += (lead - trail) * 0.16;
                trailV *= 0.72;
                trail += trailV;
            }
            squash *= 0.82;
            if (Math.abs(squash) < 0.2) squash = 0;

            const active = drag || hover || now - lastActive < IDLE_MS || glide;
            const want = drag ? WIDTH.drag : hover ? WIDTH.hover : active ? WIDTH.active : WIDTH.idle;
            if (calm) width = want;
            else {
                widthV += (want - width) * 0.2;
                widthV *= 0.62;
                width += widthV;
            }
            amp += ((calm ? 0 : Math.min(2.4, speed * 0.09)) - amp) * 0.18;
            phase += 0.18 + Math.min(1.2, speed * 0.04);

            // The pill spans both ends; squash shortens it against the end being pushed
            let y0 = inset + Math.min(lead, trail);
            let y1 = inset + Math.max(lead, trail) + len;
            if (squash > 0) y0 = Math.min(y1 - 12, y0 + squash);
            if (squash < 0) y1 = Math.max(y0 + 12, y1 + squash);
            thumb.setAttribute("d", pillPath(RAIL - 2 - WIDTH.drag / 2, y0, y1, Math.max(2, width), amp, phase));
            rail.classList.toggle("xs-active", !!active);
            rail.classList.toggle("cursor-grabbing", !!drag);

            // Fast-scroll bubble beside the pill's middle
            const showBubble = !!labelRef.current && (!!drag || now < bubbleUntil);
            bubble.classList.toggle("xs-bubble-on", showBubble);
            if (showBubble) {
                const text = labelRef.current!(el, max ? top / max : 0);
                // A soft tick each time the bubble moves on to another section or line
                if (text !== lastLabel) {
                    if (lastLabel && drag) playTick(Math.round((top / Math.max(1, max)) * 12));
                    lastLabel = text;
                }
                bubbleText.textContent = text;
                bubble.style.transform = `translate(0, ${((y0 + y1) / 2).toFixed(1)}px) translateY(-50%)`;
                bubbleShape.style.transform = `rotate(${(top / 4) % 360}deg)`;
            }

            const moving = Math.abs(lead - trail) > 0.3 || Math.abs(trailV) > 0.05 || Math.abs(want - width) > 0.05 || amp > 0.05 || squash !== 0 || glide;
            if (moving || active || showBubble) raf = requestAnimationFrame(frame);
        };
        const wake = () => {
            if (!raf) raf = requestAnimationFrame(frame);
        };

        // Pushing past an end squashes the pill against it
        const onWheel = (e: WheelEvent) => {
            const { max } = geometry();
            if (calm || !max) return;
            if (e.deltaY < 0 && el.scrollTop <= 0) squash = Math.max(-26, squash - Math.min(10, -e.deltaY / 12));
            else if (e.deltaY > 0 && el.scrollTop >= max - 1) squash = Math.min(26, squash + Math.min(10, e.deltaY / 12));
            else return;
            // A springy boing when it hits the end (once per push)
            if (performance.now() - lastBoing > 700) playBoing(Math.abs(e.deltaY) / 120);
            lastBoing = performance.now();
            lastActive = performance.now();
            wake();
        };

        const toScroll = (clientY: number, offset: number) => {
            const { track, max, len } = geometry();
            const r = el.getBoundingClientRect();
            // On-screen pixels to layout pixels (the scroller may sit under CSS zoom)
            const scale = r.height / el.offsetHeight || 1;
            const y = (clientY - r.top) / scale - inset - offset;
            return Math.max(0, Math.min(max, (y / Math.max(1, track - len)) * max));
        };
        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            const { len } = geometry();
            const r = el.getBoundingClientRect();
            const scale = r.height / el.offsetHeight || 1;
            const y = (e.clientY - r.top) / scale - inset;
            if (y >= lead && y <= lead + len) {
                // Grab the pill where it was pressed
                drag = { offset: y - lead, id: e.pointerId };
                rail.setPointerCapture(e.pointerId);
                glide = null;
            } else {
                // The track: glide so the pill centres on the press
                glide = { from: el.scrollTop, to: toScroll(e.clientY, len / 2), start: performance.now() };
                bubbleUntil = performance.now() + 900;
            }
            playPop();
            lastActive = performance.now();
            wake();
        };
        const onMove = (e: PointerEvent) => {
            if (!drag || e.pointerId !== drag.id) return;
            el.scrollTop = toScroll(e.clientY, drag.offset);
            wake();
        };
        const onUp = (e: PointerEvent) => {
            if (!drag || e.pointerId !== drag.id) return;
            drag = null;
            bubbleUntil = performance.now() + 500;
            wake();
        };
        const onEnter = () => {
            hover = true;
            wake();
        };
        const onLeave = () => {
            hover = false;
            wake();
        };

        place();
        const ro = new ResizeObserver(() => {
            place();
            wake();
        });
        ro.observe(el);
        // Content growing or shrinking changes the pill's length
        if (el.firstElementChild) ro.observe(el.firstElementChild);
        el.addEventListener("scroll", wake, { passive: true });
        el.addEventListener("wheel", onWheel, { passive: true });
        rail.addEventListener("pointerdown", onDown);
        rail.addEventListener("pointermove", onMove);
        rail.addEventListener("pointerup", onUp);
        rail.addEventListener("pointercancel", onUp);
        rail.addEventListener("pointerenter", onEnter);
        rail.addEventListener("pointerleave", onLeave);
        window.addEventListener("resize", place);
        wake();

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            el.removeEventListener("scroll", wake);
            el.removeEventListener("wheel", onWheel);
            window.removeEventListener("resize", place);
            rail.remove();
            el.classList.remove("xs-host");
            if (parentWasStatic) parent.style.position = "";
        };
    }, [ref, tone, inset]);
}
