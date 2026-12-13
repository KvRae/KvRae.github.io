import { useEffect, useRef, useState } from "react";
import { K_PATH } from "../../components/logoPath.ts";
import { unlock } from "../../utils/achievements.ts";

/** Idle time before the screensaver starts; ?screensaver in the URL shortens it, to try it */
const IDLE_MS = 60_000;
const TEST_IDLE_MS = 5_000;
/** Logo size on screen (the logo's viewBox is 127×131) */
const LOGO_W = 150;
const LOGO_H = Math.round((LOGO_W * 131) / 127);
/** Pixels per second along each axis */
const SPEED = 130;
/** How close to the other wall a bounce must be to count as a corner hit */
const CORNER_TOLERANCE = 6;
const FADE_OUT_MS = 280;
/** A new tint on every wall bounce (bright on the dark backdrop) */
const TINTS = ["#F4CE14", "#7F52FF", "#3DDC84", "#FF6B8A", "#4FC3F7", "#F2963A", "#E8E2D0"];
const SPARKS = ["#F4CE14", "#FFE9C7", "#3DDC84", "#FF6B8A", "#7F52FF"];
// Activity that restarts the idle timer. Not "scroll": Logcat and the terminal scroll themselves as they stream (a
// visitor's own scrolling comes with a wheel, touch, key or pointer event anyway)
const WAKE_EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The IDE's screensaver: after a minute with no pointer, key, wheel or touch, the KvRae logo bounces round a
 * dark screen in the classic diagonal style, taking a new tint at every wall, with sparkles and "Perfect corner hit!"
 * if it lands in a corner. Any input wakes it, and that input is swallowed (no click lands on the IDE). Only while
 * `enabled` (the IDE view with no dialog, splash, birthday screen or build); dialogs with aria-modal also hold it off.
 * The position is written per frame (transform); with reduced motion the logo just sits dimmed in the middle.
 * ?screensaver=corner aims the first run straight at the far corner.
 */
export default function Screensaver({ enabled }: { enabled: boolean }) {
    const [state, setState] = useState<"off" | "on" | "leaving">("off");

    // Idle timer: restarted by any input while enabled and off (and started again once it has been woken)
    const idle = state === "off";
    useEffect(() => {
        if (!enabled || !idle) return;
        const params = new URLSearchParams(window.location.search);
        const delay = params.has("screensaver") ? TEST_IDLE_MS : IDLE_MS;
        let timer = 0;
        const arm = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                if (document.hidden || document.querySelector('[aria-modal="true"]')) return arm();
                setState("on");
            }, delay);
        };
        const onInput = () => arm();
        arm();
        for (const ev of WAKE_EVENTS) window.addEventListener(ev, onInput, { capture: true, passive: true });
        return () => {
            window.clearTimeout(timer);
            for (const ev of WAKE_EVENTS) window.removeEventListener(ev, onInput, true);
        };
    }, [enabled, idle]);

    // Leaving the IDE (or a build, a dialog…) turns it off at once
    useEffect(() => {
        if (!enabled) setState("off");
    }, [enabled]);

    if (state === "off") return null;
    return <Saver leaving={state === "leaving"} onWake={() => setState("leaving")} onGone={() => setState("off")} />;
}

function Saver({ leaving, onWake, onGone }: { leaving: boolean; onWake: () => void; onGone: () => void }) {
    const rootRef = useRef<HTMLDivElement>(null);
    const logoRef = useRef<HTMLDivElement>(null);
    const [still] = useState(reduced);
    const wakeRef = useRef(onWake);
    useEffect(() => unlock("screensaver"), []);
    const goneRef = useRef(onGone);
    useEffect(() => {
        wakeRef.current = onWake;
        goneRef.current = onGone;
    });

    // Waking: any input, swallowed. The overlay stays up while it fades, so the click that follows a press lands on
    // it too (and is swallowed as well)
    useEffect(() => {
        let woken = false;
        let start: { x: number; y: number } | null = null;
        const wake = () => {
            if (woken) return;
            woken = true;
            wakeRef.current();
        };
        const swallow = (e: Event) => {
            e.preventDefault();
            e.stopPropagation();
            wake();
        };
        const onMove = (e: PointerEvent) => {
            // A nudge of the desk doesn't count: the pointer has to really move
            if (!start) start = { x: e.clientX, y: e.clientY };
            else if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) wake();
        };
        const swallowed = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "keydown", "keyup", "keypress", "wheel", "touchstart", "touchend"];
        for (const ev of swallowed) window.addEventListener(ev, swallow, { capture: true, passive: false });
        window.addEventListener("pointermove", onMove, { capture: true, passive: true });
        return () => {
            // Keep swallowing a moment after it's gone: the click of the press that woke it may still be on its way
            window.setTimeout(() => {
                for (const ev of swallowed) window.removeEventListener(ev, swallow, true);
            }, 60);
            window.removeEventListener("pointermove", onMove, true);
        };
    }, []);

    useEffect(() => {
        if (!leaving) return;
        const id = window.setTimeout(() => goneRef.current(), FADE_OUT_MS);
        return () => window.clearTimeout(id);
    }, [leaving]);

    // The bounce: position and tint written straight to the DOM each frame
    useEffect(() => {
        const logo = logoRef.current;
        const root = rootRef.current;
        if (still || !logo || !root) return;
        const corner = new URLSearchParams(window.location.search).get("screensaver") === "corner";
        let w = innerWidth - LOGO_W;
        let h = innerHeight - LOGO_H;
        let x: number, y: number, vx: number, vy: number;
        if (corner) {
            // Straight at the bottom-right corner: both walls are reached on the same frame
            x = 0;
            y = 0;
            const t = Math.max(w, h) / SPEED;
            vx = w / t;
            vy = h / t;
        } else {
            x = Math.random() * w;
            y = Math.random() * h;
            vx = SPEED * (Math.random() < 0.5 ? -1 : 1);
            vy = SPEED * (Math.random() < 0.5 ? -1 : 1);
        }
        let tint = 0;
        logo.style.color = TINTS[0];
        let last = performance.now();
        let raf = 0;
        const onResize = () => {
            w = innerWidth - LOGO_W;
            h = innerHeight - LOGO_H;
            x = Math.min(x, w);
            y = Math.min(y, h);
        };
        window.addEventListener("resize", onResize);

        const celebrate = () => {
            const cx = x + LOGO_W / 2;
            const cy = y + LOGO_H / 2;
            for (let i = 0; i < 18; i++) {
                const s = document.createElement("span");
                s.className = "egg2-saver-spark";
                const a = (i / 18) * Math.PI * 2;
                const d = 90 + Math.random() * 90;
                s.style.left = `${cx}px`;
                s.style.top = `${cy}px`;
                s.style.background = SPARKS[i % SPARKS.length];
                s.style.setProperty("--dx", `${Math.cos(a) * d}px`);
                s.style.setProperty("--dy", `${Math.sin(a) * d}px`);
                s.addEventListener("animationend", () => s.remove());
                root.appendChild(s);
            }
            const note = document.createElement("p");
            note.className = "egg2-saver-note";
            note.textContent = "Perfect corner hit!";
            unlock("corner");
            note.setAttribute("role", "status");
            note.addEventListener("animationend", () => note.remove());
            root.appendChild(note);
        };

        const frame = (t: number) => {
            const dt = Math.min(0.05, (t - last) / 1000);
            last = t;
            x += vx * dt;
            y += vy * dt;
            let hitX = false;
            let hitY = false;
            if (x <= 0 || x >= w) {
                x = x <= 0 ? 0 : w;
                vx = -vx;
                hitX = true;
            }
            if (y <= 0 || y >= h) {
                y = y <= 0 ? 0 : h;
                vy = -vy;
                hitY = true;
            }
            if (hitX || hitY) {
                tint = (tint + 1) % TINTS.length;
                logo.style.color = TINTS[tint];
                // A corner: both walls at once, or the other wall within a few pixels
                const nearY = y <= CORNER_TOLERANCE || y >= h - CORNER_TOLERANCE;
                const nearX = x <= CORNER_TOLERANCE || x >= w - CORNER_TOLERANCE;
                if ((hitX && hitY) || (hitX && nearY) || (hitY && nearX)) {
                    if (!hitY) {
                        y = y <= CORNER_TOLERANCE ? 0 : h;
                        vy = -vy;
                    }
                    if (!hitX) {
                        x = x <= CORNER_TOLERANCE ? 0 : w;
                        vx = -vx;
                    }
                    celebrate();
                }
            }
            logo.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", onResize);
        };
    }, [still]);

    return (
        <div ref={rootRef} className={`egg2-saver fixed inset-0 z-[95] overflow-hidden ${leaving ? "is-leaving" : ""}`} role="presentation" aria-hidden>
            <div
                ref={logoRef}
                className={`absolute left-0 top-0 ${still ? "egg2-saver-still" : ""}`}
                style={{ width: LOGO_W, height: LOGO_H, ...(still ? { transform: `translate3d(calc(50vw - ${LOGO_W / 2}px), calc(50vh - ${LOGO_H / 2}px), 0)` } : {}) }}
            >
                <svg viewBox="0 0 127 131" className="h-full w-full" fill="none">
                    <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" stroke="currentColor" strokeWidth="7" />
                    <path d={K_PATH} fill="currentColor" />
                </svg>
            </div>
            <p className="egg2-saver-hint absolute inset-x-0 bottom-6 text-center font-mono text-[12.5px]">Move the mouse or press any key</p>
        </div>
    );
}
