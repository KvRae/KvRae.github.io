import { type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { MdArrowBack } from "react-icons/md";
import { screenScale } from "../../utils/screenScale.ts";
import { reducedMotion } from "./eggs.ts";
import { unlock } from "../../utils/achievements.ts";

/*
 * Predictive back (Android 14): on a pushed screen, dragging from the left edge shrinks the screen and lets it follow
 * the finger, with the screen it goes back to peeking behind and an arrow chip at the edge. Released past the
 * threshold (or flung) it goes back, sliding away; released early it springs back. Styles are written straight to
 * the DOM while dragging, so nothing re-renders per move.
 */

/** Width of the edge that starts the gesture (phone px) */
export const BACK_EDGE = 20;
/** Height of the top app bar, left alone so its back arrow stays a plain button */
const APP_BAR = 48;
/** Progress (0–1) past which a release goes back */
const COMMIT_AT = 0.35;
/** Rightward speed (phone px per ms) that goes back whatever the progress */
const FLING = 0.6;
const SLOP = 6;

interface PredictiveBackProps {
    /** The element that shrinks and slides away (the pushed screen) */
    target: () => HTMLElement | null;
    /** Title of the screen it goes back to, drawn behind as a tonal placeholder; null when that screen is already underneath */
    peekTitle: string | null;
    onBack: () => void;
    /** Changes once the back has happened (screen key), to put the layer back in place */
    resetKey: string;
}

type Mode = "pending" | "back" | "scroll" | "none";

export function PredictiveBack({ target, peekTitle, onBack, resetKey }: PredictiveBackProps) {
    const [dragging, setDragging] = useState(false);
    const chipRef = useRef<HTMLSpanElement>(null);
    const peekRef = useRef<HTMLDivElement>(null);
    const scrimRef = useRef<HTMLSpanElement>(null);
    const gesture = useRef<{
        id: number;
        x: number;
        y: number;
        lastY: number;
        scale: number;
        width: number;
        mode: Mode;
        progress: number;
        samples: { t: number; x: number }[];
        scroller: HTMLElement | null;
    } | null>(null);
    const resetTimer = useRef(0);

    const clearTarget = () => {
        const el = target();
        if (el) for (const p of ["transform", "transition", "opacity", "border-radius", "box-shadow", "overflow", "transform-origin"]) el.style.removeProperty(p);
    };

    // Once the back has happened, the (persistent) layer goes back in place before the next screen paints
    useLayoutEffect(() => {
        window.clearTimeout(resetTimer.current);
        clearTarget();
        setDragging(false);
        // Also when the gesture goes away with the screen (back to a tab screen)
        return () => {
            window.clearTimeout(resetTimer.current);
            clearTarget();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetKey]);

    const paint = (progress: number, dy: number) => {
        const g = gesture.current;
        const el = target();
        if (!g || !el) return;
        // Ease out, so the first part of the drag does most of the shrinking, as on Android
        const e = 1 - (1 - progress) ** 2;
        el.style.transition = "none";
        el.style.transformOrigin = "100% 50%";
        el.style.transform = `translate(${e * g.width * 0.06}px, ${Math.max(-24, Math.min(24, dy * 0.12))}px) scale(${1 - 0.1 * e})`;
        el.style.borderRadius = `${Math.round(e * 30)}px`;
        el.style.overflow = "hidden";
        el.style.boxShadow = `0 ${8 * e}px ${28 * e}px rgb(0 0 0 / ${0.35 * e})`;
        if (peekRef.current) peekRef.current.style.transform = `translateX(${(1 - e) * -10}%)`;
        if (scrimRef.current) scrimRef.current.style.opacity = String(0.55 * (1 - e));
        const chip = chipRef.current;
        if (chip) {
            chip.style.top = `${g.lastY - 18}px`;
            chip.style.width = `${30 + 18 * e}px`;
            chip.style.transform = `translateX(${-30 + 42 * e}px)`;
            chip.style.opacity = String(Math.min(1, progress * 5));
            const ready = progress >= COMMIT_AT;
            if (ready !== chip.classList.contains("is-ready")) {
                chip.classList.toggle("is-ready", ready);
                if (ready) navigator.vibrate?.(8);
            }
        }
    };

    const springBack = () => {
        const el = target();
        if (el) {
            el.style.transition = reducedMotion() ? "none" : "transform 380ms cubic-bezier(0.34, 1.36, 0.64, 1), border-radius 300ms, box-shadow 300ms";
            el.style.transform = "";
            el.style.borderRadius = "0px";
            el.style.boxShadow = "";
        }
        const chip = chipRef.current;
        if (chip) {
            chip.style.transition = "opacity 200ms, transform 240ms";
            chip.style.opacity = "0";
            chip.style.transform = "translateX(-30px)";
        }
        resetTimer.current = window.setTimeout(() => {
            clearTarget();
            setDragging(false);
        }, reducedMotion() ? 0 : 400);
    };

    const commit = (width: number) => {
        unlock("peek-back");
        const el = target();
        const chip = chipRef.current;
        if (chip) {
            chip.style.transition = "opacity 160ms";
            chip.style.opacity = "0";
        }
        if (!el || reducedMotion()) return onBack();
        el.style.transition = "transform 240ms cubic-bezier(0.3, 0, 0.8, 0.15), opacity 200ms linear 40ms";
        el.style.transform = `translate(${width * 0.75}px, 0) scale(0.86)`;
        el.style.opacity = "0";
        if (peekRef.current) {
            peekRef.current.style.transition = "transform 240ms cubic-bezier(0.2, 0, 0, 1)";
            peekRef.current.style.transform = "translateX(0)";
        }
        if (scrimRef.current) {
            scrimRef.current.style.transition = "opacity 240ms";
            scrimRef.current.style.opacity = "0";
        }
        window.setTimeout(onBack, 230);
        // In case the screen doesn't change, don't leave it hidden
        resetTimer.current = window.setTimeout(() => {
            clearTarget();
            setDragging(false);
        }, 900);
    };

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        // Not the phone's drag-scroll or ripple: this edge belongs to the gesture
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        const stage = e.currentTarget.parentElement;
        const scale = screenScale(e.currentTarget);
        const top = stage ? stage.getBoundingClientRect().top : 0;
        gesture.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            lastY: (e.clientY - top) / scale,
            scale,
            width: stage?.offsetWidth ?? 360,
            mode: "pending",
            progress: 0,
            samples: [{ t: e.timeStamp, x: e.clientX }],
            scroller: null,
        };
    };

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = (e.clientX - g.x) / g.scale;
        const dy = (e.clientY - g.y) / g.scale;
        if (g.mode === "pending") {
            if (dx > SLOP && dx > Math.abs(dy)) {
                g.mode = "back";
                window.clearTimeout(resetTimer.current);
                setDragging(true);
                const chip = chipRef.current;
                if (chip) chip.style.transition = "none";
            } else if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
                // A vertical drag on the edge still scrolls the page under it
                g.mode = "scroll";
                g.scroller = underneath(e.currentTarget, e.clientX, e.clientY)?.closest<HTMLElement>(".phone-scroll") ?? null;
            } else if (dx < -SLOP) g.mode = "none";
        }
        if (g.mode === "scroll" && g.scroller) {
            const stage = e.currentTarget.parentElement;
            const top = stage ? stage.getBoundingClientRect().top : 0;
            const y = (e.clientY - top) / g.scale;
            g.scroller.scrollTop -= y - g.lastY;
            g.lastY = y;
        }
        if (g.mode !== "back") return;
        const stage = e.currentTarget.parentElement;
        g.lastY = (e.clientY - (stage ? stage.getBoundingClientRect().top : 0)) / g.scale;
        g.samples = [...g.samples.filter((s) => e.timeStamp - s.t < 100), { t: e.timeStamp, x: e.clientX }];
        g.progress = Math.max(0, Math.min(1, dx / (g.width * 0.55)));
        paint(g.progress, dy);
    };

    const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        gesture.current = null;
        if (g.mode === "pending" && e.type === "pointerup") {
            // A tap on the edge reaches whatever is under it
            const el = underneath(e.currentTarget, e.clientX, e.clientY);
            el?.closest<HTMLElement>("button, a, label, [role=button], [role=switch]")?.click();
            return;
        }
        if (g.mode !== "back") return;
        const first = g.samples[0];
        const velocity = first && e.timeStamp > first.t ? (e.clientX - first.x) / g.scale / (e.timeStamp - first.t) : 0;
        if (e.type === "pointerup" && (g.progress >= COMMIT_AT || (velocity > FLING && g.progress > 0.08))) commit(g.width);
        else springBack();
    };

    return (
        <>
            {dragging && peekTitle !== null && (
                <div ref={peekRef} className="phone-back-peek pointer-events-none absolute inset-0 z-0 bg-surface" style={{ transform: "translateX(-10%)" }} aria-hidden>
                    <div className="h-12" />
                    <p className="m3x-display px-4 pb-4 pt-1">{peekTitle}</p>
                    {[0, 1, 2].map((i) => (
                        <span key={i} className="mx-3 mb-2 block h-16 rounded-[20px] bg-surface-container" style={{ opacity: 1 - i * 0.25 }} />
                    ))}
                    <span ref={scrimRef} className="absolute inset-0 bg-surface-container-lowest" style={{ opacity: 0.55 }} />
                </div>
            )}
            <div
                className="phone-back-edge absolute bottom-0 left-0 z-40 touch-none"
                style={{ top: APP_BAR, width: BACK_EDGE }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                aria-hidden
            />
            <span ref={chipRef} className="phone-back-chip pointer-events-none absolute left-0 z-[41] grid h-9 place-items-center rounded-r-full" style={{ opacity: 0, top: 0, width: 30 }} aria-hidden>
                <MdArrowBack size={18} />
            </span>
        </>
    );
}

/** The element under a point, ignoring the gesture's own edge */
function underneath(strip: HTMLElement, x: number, y: number): HTMLElement | null {
    return (document.elementsFromPoint(x, y).find((el) => el !== strip && !strip.contains(el)) as HTMLElement | undefined) ?? null;
}
