import { useEffect, useRef } from "react";
import { arriveIn, leave, pointer, popIn } from "../utils/cursorSwap.ts";
import { isLateNight } from "../utils/lateNight.ts";

// The sprite is drawn at 36px; the head is tilted so its left ear points up-left, and that ear's tip is the hotspot.
const HOT_X = 5;
const HOT_Y = 6;
const CLICKABLE =
    'a[href], button, select, summary, label[for], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], [role="treeitem"], .cursor-pointer';
const TEXT = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea, [contenteditable="true"]';
/** Sparkles when the cat flips in after a view switch */
const SPARKS = ["#FFC56B", "#F2963A", "#FFE9C7", "#FF6B8A", "#F4CE14"];

type CatState = "idle" | "curious" | "bap" | "grumpy" | "text";

function stateFor(el: Element | null): CatState {
    if (!el) return "idle";
    if (el.closest(':disabled, [aria-disabled="true"]')) return "grumpy";
    if (el.closest(TEXT)) return "text";
    if (el.closest(CLICKABLE)) return "curious";
    return "idle";
}

const INK = "#3B2410";
const FUR = "url(#cat-fur)";

/**
 * The Profile view's animated pointer: an original ginger cat's head in the pizza pointer's sticker style, tilted so
 * its left ear is the tip, following the mouse (html[data-cat-live] hides the system cursor). Idle, it sways, blinks
 * and twitches an ear; over anything clickable it gets curious (ears up, big eyes, a wiggle and a heart); a press is a
 * bap with impact lines; on disabled controls it turns grumpy (ears flat, squinting, trembling, a no badge). Text
 * fields keep the text cursor. Each change of mood pops it in; switching from the IDE flips the pizza away and the cat
 * in where the mouse is (cursorSwap.ts). Position is written straight to the DOM per move; the moods are CSS
 * (.cat-sprite[data-state], cat-* in index.css). Late at night (00:00 to 04:59, or ?latenight) it is sleepy
 * (data-sleepy: heavy lids that lift when it gets curious, and a slow yawn now and then; egg2-cat-* in index.css).
 */
export default function CatCursor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const root = document.documentElement;
        root.setAttribute("data-cat-live", "");
        const swap = el.querySelector(".cat-swap");
        // Sleepy after midnight: checked now and every minute (the page may stay open past 5 am)
        const sleepy = () => {
            if (isLateNight()) el.dataset.sleepy = "";
            else delete el.dataset.sleepy;
        };
        sleepy();
        const sleepyTimer = window.setInterval(sleepy, 60_000);

        let hover: CatState = "idle";
        let pressed = false;
        let releaseAt = 0;
        let releaseTimer = 0;
        let lastTarget: EventTarget | null = null;
        const place = (x: number, y: number) => (el.style.transform = `translate3d(${x - HOT_X}px, ${y - HOT_Y}px, 0)`);
        const apply = () => {
            const s = pressed && (hover === "idle" || hover === "curious") ? "bap" : hover;
            const prev = el.dataset.state;
            if (prev === s) return;
            el.dataset.state = s;
            // A new mood pops in; the bap has its own squash, and coming back from it or from a text field doesn't pop
            if (swap && prev && prev !== "bap" && prev !== "text" && s !== "bap" && s !== "text") popIn(swap, -16);
        };

        // Mounted by a view switch: show up at once where the mouse is, flipping in as the pizza flips away
        if (pointer.seen) {
            place(pointer.x, pointer.y);
            lastTarget = document.elementFromPoint(pointer.x, pointer.y);
            hover = stateFor(lastTarget instanceof Element ? lastTarget : null);
            el.dataset.state = hover;
            delete el.dataset.hidden;
            if (swap && hover !== "text") arriveIn(swap, pointer.x, pointer.y, SPARKS);
        }

        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") {
                el.dataset.hidden = "";
                return;
            }
            place(e.clientX, e.clientY);
            if (el.dataset.hidden !== undefined) {
                // Shown again (back over the window): pop in
                delete el.dataset.hidden;
                if (swap) popIn(swap);
            }
            if (e.target !== lastTarget) {
                lastTarget = e.target;
                hover = stateFor(e.target instanceof Element ? e.target : null);
                apply();
            }
        };
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            clearTimeout(releaseTimer);
            pressed = true;
            // Let the bap play out even on a quick click
            releaseAt = performance.now() + 260;
            // Restart the bap on every press
            el.dataset.state = "";
            void el.offsetWidth;
            apply();
        };
        const onUp = () => {
            releaseTimer = window.setTimeout(() => {
                pressed = false;
                apply();
            }, Math.max(0, releaseAt - performance.now()));
        };
        const onOut = (e: PointerEvent) => {
            if (!e.relatedTarget) el.dataset.hidden = "";
        };
        const onBlur = () => (el.dataset.hidden = "");

        window.addEventListener("pointermove", onMove, { capture: true, passive: true });
        window.addEventListener("pointerdown", onDown, true);
        window.addEventListener("pointerup", onUp, true);
        window.addEventListener("pointercancel", onUp, true);
        document.addEventListener("pointerout", onOut, true);
        window.addEventListener("blur", onBlur);
        return () => {
            // Switching to the IDE: the cat flips away where it is
            leave(el);
            root.removeAttribute("data-cat-live");
            clearTimeout(releaseTimer);
            clearInterval(sleepyTimer);
            window.removeEventListener("pointermove", onMove, true);
            window.removeEventListener("pointerdown", onDown, true);
            window.removeEventListener("pointerup", onUp, true);
            window.removeEventListener("pointercancel", onUp, true);
            document.removeEventListener("pointerout", onOut, true);
            window.removeEventListener("blur", onBlur);
        };
    }, []);

    return (
        <div ref={ref} className="cat-sprite" data-state="idle" data-hidden="" aria-hidden>
            <div className="cat-swap" data-swap="">
                <div className="cat-pose">
                    <div className="cat-shake">
                        <svg className="cat-svg" viewBox="0 0 36 36" width="36" height="36">
                            <defs>
                                <linearGradient id="cat-fur" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0" stopColor="#FFC56B" />
                                    <stop offset="1" stopColor="#EE8A2E" />
                                </linearGradient>
                            </defs>
                            {/* The head, drawn upright around (0, 0) and tilted so the left ear's tip lands on the hotspot */}
                            <g transform="translate(17 18) rotate(-25)">
                                {/* Ears: the left one is the pointer tip; perk up when curious, flatten when grumpy */}
                                <g className="cat-ears">
                                    <g className="cat-ear-l">
                                        <path d="M-9.4 -3.6 L-5.8 -16 L-2.2 -9.6 Z" fill={FUR} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
                                        <path d="M-7.6 -5.4 L-5.7 -12.6 L-3.7 -8.8 Z" fill="#F7A1B0" />
                                    </g>
                                    <g className="cat-ear-r">
                                        <path d="M9.4 -3.6 L5.8 -16 L2.2 -9.6 Z" fill={FUR} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
                                        <path d="M7.6 -5.4 L5.7 -12.6 L3.7 -8.8 Z" fill="#F7A1B0" />
                                    </g>
                                </g>
                                {/* Head, a little wider than tall, with forehead stripes */}
                                <ellipse cx="0" cy="0" rx="10.4" ry="9.4" fill={FUR} stroke={INK} strokeWidth="1.2" />
                                <path d="M-2 -9 L-1.6 -6.2 M0 -9.3 L0 -6 M2 -9 L1.6 -6.2" stroke="#C96A1C" strokeWidth=".9" strokeLinecap="round" />
                                <path d="M-10 1.6 L-7.6 1.2 M10 1.6 L7.6 1.2" stroke="#C96A1C" strokeWidth=".8" strokeLinecap="round" />
                                <ellipse cx="0" cy="4.6" rx="4.4" ry="3.2" fill="#FFE9C7" />
                                <ellipse cx="-6.4" cy="3.4" rx="1.6" ry="1" fill="#F7A1B0" opacity=".85" />
                                <ellipse cx="6.4" cy="3.4" rx="1.6" ry="1" fill="#F7A1B0" opacity=".85" />
                                {/* Eyes: blink when idle, widen when curious, squint when grumpy */}
                                <g className="cat-eyes">
                                    <ellipse cx="-3.8" cy="-0.4" rx="1.45" ry="2" fill={INK} />
                                    <ellipse cx="3.8" cy="-0.4" rx="1.45" ry="2" fill={INK} />
                                    <circle cx="-3.3" cy="-1.1" r=".6" fill="#fff" />
                                    <circle cx="4.3" cy="-1.1" r=".6" fill="#fff" />
                                </g>
                                {/* Late at night: heavy lids over the eyes (lifted when curious) */}
                                <g className="egg2-cat-lids">
                                    <path d="M-5.7 -0.2 Q-5.6 -3.1 -3.8 -3.1 Q-2 -3.1 -1.9 -0.2 Z" fill="#F7A34A" />
                                    <path d="M1.9 -0.2 Q2 -3.1 3.8 -3.1 Q5.6 -3.1 5.7 -0.2 Z" fill="#F7A34A" />
                                    <path d="M-5.6 -0.3 Q-3.8 0.5 -2 -0.3 M2 -0.3 Q3.8 0.5 5.6 -0.3" fill="none" stroke={INK} strokeWidth=".8" strokeLinecap="round" />
                                </g>
                                <path d="M-1 2.6 L1 2.6 L0 3.7 Z" fill="#E5607A" stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
                                <path d="M-1.6 4.6 Q-.8 5.6 0 4.4 Q.8 5.6 1.6 4.6" fill="none" stroke={INK} strokeWidth=".7" strokeLinecap="round" />
                                {/* …and a slow yawn now and then */}
                                <g className="egg2-cat-yawn">
                                    <ellipse cx="0" cy="6.2" rx="1.9" ry="2.4" fill="#8A2B3A" stroke={INK} strokeWidth=".6" />
                                    <ellipse cx="0" cy="7.6" rx="1.2" ry=".8" fill="#F7A1B0" />
                                </g>
                                <g stroke={INK} strokeWidth=".5" strokeLinecap="round" opacity=".75">
                                    <path d="M-4.6 4.2 L-13 3.2" /><path d="M-4.6 5.4 L-12.6 6.6" />
                                    <path d="M4.6 4.2 L13 3.2" /><path d="M4.6 5.4 L12.6 6.6" />
                                </g>
                            </g>
                        </svg>
                    </div>
                </div>
            </div>
            {/* curious: a heart floats up */}
            <svg className="cat-heart" viewBox="0 0 12 11" width="11" height="10">
                <path d="M6 10 C2 7.4 .8 5.6 .8 3.6 A2.6 2.6 0 0 1 6 2.6 A2.6 2.6 0 0 1 11.2 3.6 C11.2 5.6 10 7.4 6 10 Z" fill="#FF6B8A" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
                <path d="M3 3.6 Q3.2 2.6 4.2 2.4" fill="none" stroke="#fff" strokeWidth=".8" strokeLinecap="round" />
            </svg>
            {/* bap: impact lines around the ear tip */}
            <svg className="cat-impact" viewBox="0 0 20 20" width="20" height="20">
                <g stroke={INK} strokeWidth="3" strokeLinecap="round">
                    <path d="M3 9 L.5 8" /><path d="M9 3 L8 .5" /><path d="M4.4 4.4 L2.4 2.4" />
                </g>
                <g stroke="#F4CE14" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M3 9 L.5 8" /><path d="M9 3 L8 .5" /><path d="M4.4 4.4 L2.4 2.4" />
                </g>
            </svg>
            {/* grumpy: not allowed */}
            <svg className="cat-no" viewBox="0 0 16 16" width="16" height="16">
                <circle cx="8" cy="8" r="6" fill="#fff" stroke={INK} strokeWidth="3.4" />
                <circle cx="8" cy="8" r="6" fill="none" stroke="#E5483A" strokeWidth="2" />
                <path d="M3.8 3.8 L12.2 12.2" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
                <path d="M3.8 3.8 L12.2 12.2" stroke="#E5483A" strokeWidth="2" strokeLinecap="round" />
            </svg>
        </div>
    );
}
