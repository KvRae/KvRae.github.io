import { useEffect, useRef } from "react";
import dumbbell from "../assets/cursors/dumbbell.svg";

// The sprite is drawn at 36px; its hotspot is the gold end cap at the top left.
const HOT = 3.4;
const CLICKABLE =
    'a[href], button, select, summary, label[for], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], [role="treeitem"], .cursor-pointer';
const TEXT = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea, [contenteditable="true"]';

type GymState = "idle" | "pump" | "slam" | "heavy" | "text";

function stateFor(el: Element | null): GymState {
    if (!el) return "idle";
    if (el.closest(':disabled, [aria-disabled="true"]')) return "heavy";
    if (el.closest(TEXT)) return "text";
    if (el.closest(CLICKABLE)) return "pump";
    return "idle";
}

/**
 * The Profile view's animated pointer: a dumbbell that follows the mouse (the system cursor is hidden by
 * html[data-gym-live]). It sways when idle, pumps curls over anything clickable, slams on a press and sags
 * under the weight on disabled controls; text fields keep the text cursor. Position is written straight to the
 * DOM per move, the states are CSS (.gym-sprite[data-state], gym-* in index.css), transform and opacity only.
 */
export default function GymCursor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const root = document.documentElement;
        root.setAttribute("data-gym-live", "");

        let hover: GymState = "idle";
        let pressed = false;
        let releaseAt = 0;
        let releaseTimer = 0;
        let lastTarget: EventTarget | null = null;
        const apply = () => {
            const s = pressed && (hover === "idle" || hover === "pump") ? "slam" : hover;
            if (el.dataset.state !== s) el.dataset.state = s;
        };
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") {
                el.dataset.hidden = "";
                return;
            }
            el.style.transform = `translate3d(${e.clientX - HOT}px, ${e.clientY - HOT}px, 0)`;
            delete el.dataset.hidden;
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
            // Let the slam play out even on a quick click
            releaseAt = performance.now() + 260;
            // Restart the slam on every press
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
            root.removeAttribute("data-gym-live");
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
        <div ref={ref} className="gym-sprite" data-state="idle" data-hidden="" aria-hidden>
            <div className="gym-pose">
                <div className="gym-shake">
                    <img className="gym-bell" src={dumbbell} alt="" width={36} height={36} draggable={false} />
                </div>
            </div>
            {/* pump: a rep counter and a drop of sweat */}
            <span className="gym-rep">+1</span>
            <svg className="gym-sweat" viewBox="0 0 8 10" width="8" height="10">
                <path d="M4 .8 Q7 5 7 6.6 A3 3 0 0 1 1 6.6 Q1 5 4 .8 Z" fill="#9AD8FF" stroke="#3B2410" strokeWidth=".9" />
                <path d="M2.6 6.4 Q2.6 5.4 3.4 4.6" fill="none" stroke="#fff" strokeWidth=".8" strokeLinecap="round" />
            </svg>
            {/* slam: impact lines at the far plate */}
            <svg className="gym-impact" viewBox="0 0 20 20" width="20" height="20">
                <g stroke="#3B2410" strokeWidth="3" strokeLinecap="round">
                    <path d="M13 4 L16 1.5" /><path d="M16 9 L19.5 9" /><path d="M14 14 L17 17" /><path d="M8 15.5 L8 19" />
                </g>
                <g stroke="#F4CE14" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M13 4 L16 1.5" /><path d="M16 9 L19.5 9" /><path d="M14 14 L17 17" /><path d="M8 15.5 L8 19" />
                </g>
            </svg>
            {/* heavy: not allowed */}
            <svg className="gym-no" viewBox="0 0 16 16" width="16" height="16">
                <circle cx="8" cy="8" r="6" fill="#fff" stroke="#3B2410" strokeWidth="3.4" />
                <circle cx="8" cy="8" r="6" fill="none" stroke="#E5483A" strokeWidth="2" />
                <path d="M3.8 3.8 L12.2 12.2" stroke="#3B2410" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M3.8 3.8 L12.2 12.2" stroke="#E5483A" strokeWidth="2" strokeLinecap="round" />
            </svg>
        </div>
    );
}
