import { type CSSProperties, useEffect, useRef } from "react";
import { shapePath } from "../../utils/shapes.ts";
import { SPLASH_BG } from "./SplashScreen.tsx";

/* Replay intro, between closing the page and the splash: a clock winds time back, then the loading screen starts over. */

export const REWIND_MS = 2300;
const RUN_FROM = 250; // the clock has popped in
const RUN_TO = 1900; // the time has wound back; then the clock implodes into the splash

// The gold scheme's roles (dark): primary, on-primary, primary container and its content, a raised surface
const GOLD = "#f4ce14";
const ON_PRIMARY = "#3a3000";
const CONTAINER = "#554500";
const ON_CONTAINER = "#ffe170";
const SURFACE_HIGH = "#2b2817";
const RINGS = ["cookie9", "flower", "sunny", "cookie4"] as const;
const pad = (n: number) => String(n).padStart(2, "0");
const clockText = (ms: number) => {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * An M3 Expressive clock (scalloped face on the gold container, pill markers and two-tone pill hands) whose hands spin backwards while the digital time counts back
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
            {/* Shape outlines pulled in towards the clock while turning back, like time being drawn in */}
            {RINGS.map((shape, i) => (
                <span key={i} className="rewind-ring absolute left-1/2 top-1/2 h-[46vmax] w-[46vmax]" style={{ "--delay": `${200 + i * 330}ms` } as CSSProperties} aria-hidden>
                    <svg viewBox="-4 -4 208 208" className="h-full w-full overflow-visible">
                        <path d={shapePath(shape)} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
                    </svg>
                </span>
            ))}

            <div className="rewind-out flex flex-col items-center">
                {/* M3 Expressive clock: a scalloped face on the primary container, pill markers, two-tone pill hands */}
                <div className="rewind-pop relative h-60 w-60 sm:h-72 sm:w-72">
                    <div className="rewind-seal absolute inset-0">
                        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
                            <path d={shapePath("cookie9")} fill={CONTAINER} />
                        </svg>
                    </div>
                    <div className="absolute inset-[11%]">
                        {Array.from({ length: 12 }, (_, i) => (
                            <span key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 30}deg)` }} aria-hidden>
                                <span
                                    className={`absolute left-1/2 top-[3%] -translate-x-1/2 rounded-full ${i % 3 === 0 ? "h-[9%] w-[4.5%]" : "h-[4.5%] w-[4.5%] opacity-45"}`}
                                    style={{ backgroundColor: ON_CONTAINER }}
                                />
                            </span>
                        ))}
                        {/* Hands: HTML wrappers turned by transform (cheap), never SVG geometry */}
                        <span className="rewind-hand absolute inset-0" style={{ "--a": `${hourAngle}deg`, "--to": `${hourTo}deg` } as CSSProperties} aria-hidden>
                            <span className="absolute bottom-[46%] left-1/2 h-[30%] w-[9%] -translate-x-1/2 rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.35)]" style={{ backgroundColor: ON_CONTAINER }} />
                        </span>
                        <span className="rewind-hand absolute inset-0" style={{ "--a": `${minuteAngle}deg`, "--to": `${minuteTo}deg` } as CSSProperties} aria-hidden>
                            <span className="absolute bottom-[46%] left-1/2 h-[42%] w-[6%] -translate-x-1/2 rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.35)]" style={{ backgroundColor: GOLD }} />
                        </span>
                        {/* Pivot: a small sunny seal */}
                        <span className="absolute left-1/2 top-1/2 h-[15%] w-[15%] -translate-x-1/2 -translate-y-1/2" aria-hidden>
                            <svg viewBox="0 0 200 200" className="h-full w-full">
                                <path d={shapePath("sunny")} fill={GOLD} />
                                <circle cx="100" cy="100" r="34" fill={CONTAINER} />
                            </svg>
                        </span>
                    </div>
                </div>

                {/* Digital time in a tonal pill, with the rewind icon on a shaped badge */}
                <div className="rewind-label mt-9 flex items-center gap-3 rounded-full py-2 pl-2 pr-6" style={{ backgroundColor: SURFACE_HIGH }}>
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center" style={{ color: ON_PRIMARY }}>
                        <svg viewBox="0 0 200 200" className="rewind-badge absolute inset-0 h-full w-full" aria-hidden>
                            <path d={shapePath("cookie4")} fill={GOLD} />
                        </svg>
                        <svg viewBox="0 0 24 24" className="rewind-arrows relative h-6 w-6" fill="currentColor" aria-hidden>
                            <path d="M11 6v12l-8.5-6L11 6zm.5 6l8.5 6V6l-8.5 6z" />
                        </svg>
                    </span>
                    <span ref={digits} className="text-[34px] font-extrabold tabular-nums tracking-[-0.02em] text-white sm:text-[40px]">
                        {clockText(now.current)}
                    </span>
                </div>
                <p
                    className="rewind-label mt-3 rounded-full border px-3.5 py-1 text-[13px] font-semibold tracking-[0.01em]"
                    style={{ animationDelay: "160ms", borderColor: `${GOLD}55`, color: ON_CONTAINER }}
                >
                    Rewinding to the start…
                </p>
            </div>
        </div>
    );
}
