import { type CSSProperties, useEffect, useRef } from "react";
import { shapePath } from "../../utils/shapes.ts";
import { SPLASH_BG } from "./SplashScreen.tsx";

/* Replay intro, between closing the page and the splash: a clock winds time back, then the loading screen starts over. */

export const REWIND_MS = 2300;
const RUN_FROM = 250; // the clock has popped in
const RUN_TO = 1900; // the time has wound back; then the clock implodes into the splash

const GOLD = "#f4ce14";
const pad = (n: number) => String(n).padStart(2, "0");
const clockText = (ms: number) => {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A gold M3 Expressive clock (sunny seal, dark face) whose hands spin backwards while the digital time counts back
 * from now (by the visit, at least a few hours), with rings pulled in towards it. Only transforms and opacity animate; the
 * digits are written straight into the DOM, so nothing re-renders per frame.
 */
export default function RewindClock({ onDone }: { onDone: () => void }) {
    const digits = useRef<HTMLSpanElement>(null);
    const now = useRef(Date.now());
    // How far the clock winds back: the time spent here, but at least a few hours so the digits visibly fly back
    const arrived = useRef(Math.min(performance.timeOrigin, now.current - 3 * 3_600_000));

    useEffect(() => {
        const start = performance.now();
        let frame = 0;
        const tick = () => {
            const t = Math.min(Math.max((performance.now() - start - RUN_FROM) / (RUN_TO - RUN_FROM), 0), 1);
            if (digits.current) digits.current.textContent = clockText(now.current - (now.current - arrived.current) * easeInOut(t));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        const done = setTimeout(onDone, REWIND_MS);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(done);
        };
    }, [onDone]);

    // Hands start at the real time and wind back (with a few extra turns) to land on the arrival time
    const d = new Date(now.current);
    const minuteAngle = (d.getMinutes() + d.getSeconds() / 60) * 6;
    const hourAngle = ((d.getHours() % 12) + d.getMinutes() / 60) * 30;
    const backMinutes = (now.current - arrived.current) / 60_000;
    const minuteTo = minuteAngle - backMinutes * 6 - 6 * 360;
    const hourTo = hourAngle - backMinutes * 0.5 - 360;

    return (
        <div className="fixed inset-0 z-[62] grid place-items-center overflow-hidden font-sans" style={{ backgroundColor: SPLASH_BG }} role="status" aria-label="Rewinding to the start">
            {/* Rings pulled in towards the clock, like time being drawn back */}
            {[0, 1, 2, 3].map((i) => (
                <span
                    key={i}
                    className="rewind-ring absolute left-1/2 top-1/2 h-[46vmax] w-[46vmax] rounded-full border-2"
                    style={{ borderColor: `${GOLD}55`, "--delay": `${200 + i * 330}ms` } as CSSProperties}
                    aria-hidden
                />
            ))}

            <div className="rewind-out flex flex-col items-center">
                <div className="rewind-pop relative h-56 w-56 sm:h-64 sm:w-64">
                    <div className="rewind-seal absolute inset-0">
                        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
                            <path d={shapePath("sunny")} fill={GOLD} />
                        </svg>
                    </div>
                    <div className="absolute inset-[13%] rounded-full bg-[#1d1a0b] shadow-[inset_0_0_0_3px_rgba(244,206,20,0.25)]">
                        {Array.from({ length: 12 }, (_, i) => (
                            <span key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 30}deg)` }} aria-hidden>
                                <span className={`absolute left-1/2 top-[6%] -translate-x-1/2 rounded-full ${i % 3 === 0 ? "h-3 w-1.5 bg-[#f4ce14]" : "h-1.5 w-1.5 bg-white/35"}`} />
                            </span>
                        ))}
                        {/* Hands: HTML wrappers turned by transform (cheap), never SVG geometry */}
                        <span className="rewind-hand absolute inset-0" style={{ "--a": `${hourAngle}deg`, "--to": `${hourTo}deg` } as CSSProperties} aria-hidden>
                            <span className="absolute bottom-1/2 left-1/2 h-[26%] w-2 -translate-x-1/2 rounded-full bg-white" />
                        </span>
                        <span className="rewind-hand absolute inset-0" style={{ "--a": `${minuteAngle}deg`, "--to": `${minuteTo}deg` } as CSSProperties} aria-hidden>
                            <span className="absolute bottom-1/2 left-1/2 h-[38%] w-1.5 -translate-x-1/2 rounded-full bg-[#f4ce14]" />
                        </span>
                        <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#f4ce14] bg-[#1d1a0b]" aria-hidden />
                    </div>
                </div>

                <div className="rewind-label mt-9 flex items-center gap-3 text-[#f4ce14]">
                    <svg viewBox="0 0 24 24" className="rewind-arrows h-7 w-7" fill="currentColor" aria-hidden>
                        <path d="M11 6v12l-8.5-6L11 6zm.5 6l8.5 6V6l-8.5 6z" />
                    </svg>
                    <span ref={digits} className="font-mono text-[34px] font-bold tabular-nums tracking-tight text-white sm:text-[40px]">
                        {clockText(now.current)}
                    </span>
                </div>
                <p className="rewind-label mt-2 text-sm text-white/55" style={{ animationDelay: "160ms" }}>
                    Rewinding to the start…
                </p>
            </div>
        </div>
    );
}
