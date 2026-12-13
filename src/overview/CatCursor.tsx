import { useEffect, useRef } from "react";
import { popIn } from "../utils/cursorSwap.ts";

// The sprite is drawn at 36px; its hotspot is the tip of the cat's paw at the top left.
const HOT = 3;
const CLICKABLE =
    'a[href], button, select, summary, label[for], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], [role="treeitem"], .cursor-pointer';
const TEXT = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea, [contenteditable="true"]';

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
 * The Profile view's animated pointer: a ginger cat (an original sticker in the pizza pointer's style) reaching its
 * paw to the tip, following the mouse (html[data-cat-live] hides the system cursor). Idle, it sways, swishes its tail
 * and blinks; over anything clickable it gets curious (ears up, big eyes, a wiggle and a heart); a press is a bap with
 * impact lines; on disabled controls it turns grumpy (ears flat, squinting, trembling, a no badge). Text fields keep
 * the text cursor. Each change of mood, and showing up after a view switch, pops it in (cursorSwap.ts). Position is
 * written straight to the DOM per move; the moods are CSS (.cat-sprite[data-state], cat-* in index.css).
 */
export default function CatCursor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const root = document.documentElement;
        root.setAttribute("data-cat-live", "");
        const swap = el.querySelector(".cat-swap");

        let hover: CatState = "idle";
        let pressed = false;
        let releaseAt = 0;
        let releaseTimer = 0;
        let lastTarget: EventTarget | null = null;
        const apply = () => {
            const s = pressed && (hover === "idle" || hover === "curious") ? "bap" : hover;
            const prev = el.dataset.state;
            if (prev === s) return;
            el.dataset.state = s;
            // A new mood pops in; the bap has its own squash, and coming back from it or from a text field doesn't pop
            if (swap && prev && prev !== "bap" && prev !== "text" && s !== "bap" && s !== "text") popIn(swap, -16);
        };
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") {
                el.dataset.hidden = "";
                return;
            }
            el.style.transform = `translate3d(${e.clientX - HOT}px, ${e.clientY - HOT}px, 0)`;
            if (el.dataset.hidden !== undefined) {
                // Shown again (or the first move after switching to the Profile): pop in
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
            root.removeAttribute("data-cat-live");
            clearTimeout(releaseTimer);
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
            <div className="cat-swap">
                <div className="cat-pose">
                    <div className="cat-shake">
                        <svg className="cat-svg" viewBox="0 0 36 36" width="36" height="36">
                            <defs>
                                <linearGradient id="cat-fur" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0" stopColor="#FFC56B" />
                                    <stop offset="1" stopColor="#EE8A2E" />
                                </linearGradient>
                            </defs>
                            {/* Tail, behind the body: swishes from its base */}
                            <g className="cat-tail">
                                <path d="M29.5 29.5 Q35 28.5 34 22 Q33.4 18.6 30.6 19.2" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
                                <path d="M29.5 29.5 Q35 28.5 34 22 Q33.4 18.6 30.6 19.2" fill="none" stroke="#F2963A" strokeWidth="2.6" strokeLinecap="round" />
                                <path d="M33.6 20.6 Q33 19.2 31.6 19.3" fill="none" stroke="#FFE9C7" strokeWidth="1.6" strokeLinecap="round" />
                            </g>
                            {/* Body */}
                            <ellipse cx="25" cy="28" rx="7.4" ry="5.4" fill={FUR} stroke={INK} strokeWidth="1.1" />
                            <path d="M21 31.2 Q24.6 32.6 28.4 31" fill="none" stroke="#C96A1C" strokeWidth=".8" strokeLinecap="round" />
                            {/* Ears: perk up when curious, flatten when grumpy */}
                            <g className="cat-ears">
                                <path d="M13.4 17.2 L13 10 L18.6 13.4 Z" fill={FUR} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
                                <path d="M14.3 15.6 L14.1 12 L17 13.8 Z" fill="#F7A1B0" />
                                <path d="M21.4 13 L27.2 10.4 L26.8 17.4 Z" fill={FUR} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
                                <path d="M22.8 13.6 L25.9 12.2 L25.7 15.8 Z" fill="#F7A1B0" />
                            </g>
                            {/* Head */}
                            <circle cx="20" cy="20" r="7.4" fill={FUR} stroke={INK} strokeWidth="1.1" />
                            <path d="M18.6 13.3 L18.9 15.4 M20.4 13 L20.4 15.2 M22.1 13.4 L21.8 15.4" stroke="#C96A1C" strokeWidth=".8" strokeLinecap="round" />
                            <ellipse cx="20" cy="23.6" rx="3.6" ry="2.6" fill="#FFE9C7" />
                            <ellipse cx="15.4" cy="22.4" rx="1.3" ry=".8" fill="#F7A1B0" opacity=".8" />
                            <ellipse cx="24.6" cy="22.4" rx="1.3" ry=".8" fill="#F7A1B0" opacity=".8" />
                            {/* Eyes: blink when idle, widen when curious, squint when grumpy */}
                            <g className="cat-eyes">
                                <ellipse cx="17.2" cy="19.6" rx="1.15" ry="1.6" fill={INK} />
                                <ellipse cx="22.8" cy="19.6" rx="1.15" ry="1.6" fill={INK} />
                                <circle cx="17.6" cy="19" r=".45" fill="#fff" />
                                <circle cx="23.2" cy="19" r=".45" fill="#fff" />
                            </g>
                            <path d="M19.2 22 L20.8 22 L20 22.9 Z" fill="#E5607A" stroke={INK} strokeWidth=".5" strokeLinejoin="round" />
                            <path d="M18.6 23.6 Q19.3 24.4 20 23.4 Q20.7 24.4 21.4 23.6" fill="none" stroke={INK} strokeWidth=".6" strokeLinecap="round" />
                            <g stroke={INK} strokeWidth=".45" strokeLinecap="round" opacity=".75">
                                <path d="M15.6 23.2 L11.6 22.6" /><path d="M15.6 24.2 L11.8 24.8" />
                                <path d="M24.4 23.2 L28.4 22.6" /><path d="M24.4 24.2 L28.2 24.8" />
                            </g>
                            {/* Arm and paw reaching to the tip (the hotspot) */}
                            <path d="M13.6 22.4 L5.6 6.4" stroke={INK} strokeWidth="5" strokeLinecap="round" />
                            <path d="M13.6 22.4 L5.6 6.4" stroke="#F7A445" strokeWidth="3.1" strokeLinecap="round" />
                            <circle cx="5.2" cy="5.6" r="3.1" fill="#FFE9C7" stroke={INK} strokeWidth="1.1" />
                            <g fill="#F7A1B0">
                                <circle cx="3.6" cy="5" r=".7" /><circle cx="4.6" cy="3.7" r=".7" /><circle cx="6.1" cy="3.9" r=".7" />
                                <ellipse cx="5.6" cy="6.3" rx="1.2" ry="1" />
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
            {/* bap: impact lines around the paw */}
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
