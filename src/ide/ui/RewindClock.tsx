import { type CSSProperties, useCallback, useEffect, useRef } from "react";
import { FaBug } from "react-icons/fa6";
import { VscGitCommit } from "react-icons/vsc";
import { shapePath } from "../../utils/shapes.ts";
import { SPLASH_BG } from "./SplashScreen.tsx";

/*
 * Replay intro, between closing the page and the splash: a clock winds time back while a terminal runs
 * `git reset --hard HEAD~∞`, programmer gags cycle under it, code is sucked into the clock, a bug moonwalks around the
 * face, commits count down, bugs come back and the coffee un-drinks itself. Then the loading screen starts over.
 * A click or any key skips it.
 */

export const REWIND_MS = 3900;
const RUN_FROM = 250; // the clock has popped in
const RUN_TO = 3400; // the time has wound back; then the clock implodes into the splash
const TYPE_MS = 650; // the git command types in
const COMMAND = "git reset --hard HEAD~∞";
const COMMITS = 1337;
const BUGS = 99;

// The gold scheme's roles (dark): primary, on-primary, primary container and its content, a raised surface
const GOLD = "#f4ce14";
const ON_PRIMARY = "#3a3000";
const CONTAINER = "#554500";
const ON_CONTAINER = "#ffe170";
const SURFACE_HIGH = "#2b2817";
const COFFEE = "#8a5a2b";
const RINGS = ["cookie9", "flower", "sunny", "cookie4"] as const;

// Shown one after another while time winds back; the last one stays: it's where every programmer started
const JOKES = [
    "Un-pushing from main…",
    "Ctrl+Z × 9,001",
    "Re-adding the bugs I fixed…",
    "Un-drinking the coffee…",
    "Rolling back Friday's deploy…",
    "Re-opening 47 Stack Overflow tabs…",
];
const FINAL = 'println("Hello, World!")';
const FINAL_HOLD = 650; // how long the punchline stays before the implosion
const JOKE_MS = (RUN_TO - RUN_FROM - 100 - FINAL_HOLD) / JOKES.length;

// Bits of a career, spiralling backwards into the clock
const TOKENS = ["Ctrl+Z", "};", "// TODO", "git revert", "NullPointerException", "404", "--force", "it works on my machine", "undo()", "!!", "merge conflict", "lateinit", "¯\\_(ツ)_/¯", "@Composable"];

const pad = (n: number) => String(n).padStart(2, "0");
const clockText = (ms: number) => {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * An M3 Expressive clock (scalloped face on the gold container, pill markers and two-tone pill hands) whose hands spin backwards while the digital time counts back
 * from now (by the visit, at least a few hours). Only transforms and opacity animate; the typed command, digits and counters
 * are written straight into the DOM, so nothing re-renders per frame.
 */
export default function RewindClock({ onDone }: { onDone: () => void }) {
    const digits = useRef<HTMLSpanElement>(null);
    const typed = useRef<HTMLSpanElement>(null);
    const commits = useRef<HTMLSpanElement>(null);
    const bugs = useRef<HTMLSpanElement>(null);
    const cups = useRef<HTMLSpanElement>(null);
    const now = useRef(Date.now());
    // How far the clock winds back: the time spent here, but at least a few hours so the digits visibly fly back
    const arrived = useRef(Math.min(performance.timeOrigin, now.current - 3 * 3_600_000));

    // Finishing (on time or skipped) happens once
    const finished = useRef(false);
    const finish = useCallback(() => {
        if (finished.current) return;
        finished.current = true;
        onDone();
    }, [onDone]);

    useEffect(() => {
        const start = performance.now();
        let frame = 0;
        const tick = () => {
            const elapsed = performance.now() - start;
            const t = Math.min(Math.max((elapsed - RUN_FROM) / (RUN_TO - RUN_FROM), 0), 1);
            const e = easeInOut(t);
            if (digits.current) digits.current.textContent = clockText(now.current - (now.current - arrived.current) * e);
            if (typed.current) typed.current.textContent = COMMAND.slice(0, Math.ceil((Math.min(elapsed, TYPE_MS) / TYPE_MS) * COMMAND.length));
            if (commits.current) commits.current.textContent = String(Math.max(1, Math.round(COMMITS - (COMMITS - 1) * e)));
            if (bugs.current) bugs.current.textContent = String(Math.round(BUGS * e));
            if (cups.current) cups.current.textContent = `${Math.round(100 * e)}%`;
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        const done = setTimeout(finish, REWIND_MS);
        // Press any key to skip (wherever the any key is)
        const onKey = () => finish();
        window.addEventListener("keydown", onKey);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(done);
            window.removeEventListener("keydown", onKey);
        };
    }, [finish]);

    // Hands start at the real time and wind back (with a few extra turns) to land on the arrival time
    const d = new Date(now.current);
    const minuteAngle = (d.getMinutes() + d.getSeconds() / 60) * 6;
    const hourAngle = ((d.getHours() % 12) + d.getMinutes() / 60) * 30;
    const backMinutes = (now.current - arrived.current) / 60_000;
    const minuteTo = minuteAngle - backMinutes * 6 - 8 * 360;
    const hourTo = hourAngle - backMinutes * 0.5 - 2 * 360;

    const timing = { "--run-from": `${RUN_FROM}ms`, "--run-ms": `${RUN_TO - RUN_FROM}ms`, "--out-at": `${RUN_TO}ms` } as CSSProperties;

    return (
        <div
            className="fixed inset-0 z-[62] grid cursor-pointer place-items-center overflow-hidden font-sans"
            style={{ backgroundColor: SPLASH_BG, ...timing }}
            role="status"
            aria-label="Rewinding to the start"
            onPointerDown={finish}
        >
            {/* Shape outlines pulled in towards the clock while turning back, like time being drawn in */}
            {RINGS.map((shape, i) => (
                <span key={i} className="rewind-ring absolute left-1/2 top-1/2 h-[46vmax] w-[46vmax]" style={{ "--delay": `${200 + i * 600}ms` } as CSSProperties} aria-hidden>
                    <svg viewBox="-4 -4 208 208" className="h-full w-full overflow-visible">
                        <path d={shapePath(shape)} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
                    </svg>
                </span>
            ))}

            {/* Code spiralling backwards into the clock */}
            {TOKENS.map((token, i) => (
                <span
                    key={token}
                    className="rewind-token absolute left-1/2 top-1/2"
                    style={{ "--ang": `${(i * 360) / TOKENS.length + (i % 3) * 11}deg`, "--delay": `${150 + ((i * 7) % TOKENS.length) * 170}ms` } as CSSProperties}
                    aria-hidden
                >
                    <span
                        className="block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[13px] font-medium"
                        style={{ borderColor: `${GOLD}40`, backgroundColor: `${SURFACE_HIGH}cc`, color: i % 4 === 0 ? GOLD : ON_CONTAINER }}
                    >
                        {token}
                    </span>
                </span>
            ))}

            <div className="rewind-out relative flex w-full max-w-[36rem] flex-col items-center px-4">
                {/* A tiny terminal that resets the whole career */}
                <div className="rewind-label mb-6 w-[min(22rem,88vw)] overflow-hidden rounded-2xl font-mono text-[13px] shadow-[0_8px_24px_rgba(0,0,0,0.35)]" style={{ backgroundColor: SURFACE_HIGH, animationDelay: "0ms" }}>
                    <div className="flex items-center gap-1.5 px-3 py-2" style={{ backgroundColor: "#00000033" }} aria-hidden>
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b6b]" />
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GOLD }} />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#7ee787]" />
                        <span className="ml-2 text-[11.5px] text-white/45">~/career</span>
                    </div>
                    <div className="px-3.5 py-2.5 leading-relaxed">
                        <p className="text-white">
                            <span style={{ color: GOLD }}>$ </span>
                            <span ref={typed} />
                            <span className="rewind-caret ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em]" style={{ backgroundColor: GOLD }} aria-hidden />
                        </p>
                        <p className="rewind-late text-[#7ee787]" style={{ "--delay": `${TYPE_MS + 150}ms` } as CSSProperties}>
                            Rewinding {COMMITS.toLocaleString("en")} commits… no regrets.
                        </p>
                        <p className="rewind-late text-white/80" style={{ "--delay": `${RUN_TO - 250}ms` } as CSSProperties}>
                            HEAD is now at <span style={{ color: GOLD }}>0000001</span> Hello, World!
                        </p>
                    </div>
                </div>

                {/* M3 Expressive clock: a scalloped face on the primary container, pill markers, two-tone pill hands */}
                <div className="rewind-pop relative h-[min(15rem,30vh)] w-[min(15rem,30vh)] sm:h-[min(17rem,32vh)] sm:w-[min(17rem,32vh)]">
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
                    {/* A bug moonwalking around the rim: it faces forward but goes backwards */}
                    <span className="rewind-orbit absolute -inset-[7%]" aria-hidden>
                        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
                            <span className="rewind-moonwalk block text-[22px]" style={{ color: "#ff8a80" }}>
                                <FaBug />
                            </span>
                        </span>
                    </span>
                </div>

                {/* Digital time in a tonal pill, with the rewind icon on a shaped badge */}
                <div className="rewind-label mt-7 flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-5" style={{ backgroundColor: SURFACE_HIGH }}>
                    <span className="relative grid h-11 w-11 shrink-0 place-items-center" style={{ color: ON_PRIMARY }}>
                        <svg viewBox="0 0 200 200" className="rewind-badge absolute inset-0 h-full w-full" aria-hidden>
                            <path d={shapePath("cookie4")} fill={GOLD} />
                        </svg>
                        <svg viewBox="0 0 24 24" className="rewind-arrows relative h-6 w-6" fill="currentColor" aria-hidden>
                            <path d="M11 6v12l-8.5-6L11 6zm.5 6l8.5 6V6l-8.5 6z" />
                        </svg>
                    </span>
                    <span ref={digits} className="text-[30px] font-extrabold tabular-nums tracking-[-0.02em] text-white sm:text-[36px]">
                        {clockText(now.current)}
                    </span>
                </div>

                {/* Career stats, going the wrong way */}
                <div className="rewind-label mt-3 flex flex-wrap justify-center gap-2 text-[12.5px] font-semibold" style={{ animationDelay: "120ms", color: ON_CONTAINER }}>
                    <span className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ backgroundColor: SURFACE_HIGH }}>
                        <VscGitCommit className="text-[15px]" style={{ color: GOLD }} aria-hidden />
                        <span ref={commits} className="tabular-nums text-white">{COMMITS}</span> commits
                    </span>
                    <span className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ backgroundColor: SURFACE_HIGH }}>
                        <FaBug className="text-[12px]" style={{ color: "#ff8a80" }} aria-hidden />
                        <span ref={bugs} className="tabular-nums text-white">0</span> bugs back
                    </span>
                    <span className="flex items-center gap-1.5 rounded-full px-3 py-1" style={{ backgroundColor: SURFACE_HIGH }}>
                        {/* A mug that refills itself */}
                        <span className="relative inline-block h-[13px] w-[11px]" aria-hidden>
                            <span className="absolute inset-0 overflow-hidden rounded-b-[4px] rounded-t-[1px] border-[1.5px]" style={{ borderColor: GOLD }}>
                                <span className="rewind-coffee absolute inset-0" style={{ backgroundColor: COFFEE }} />
                            </span>
                            <span className="absolute -right-[5px] top-[3px] h-[6px] w-[5px] rounded-r-full border-[1.5px] border-l-0" style={{ borderColor: GOLD }} />
                        </span>
                        <span className="ml-1">coffee</span>
                        <span ref={cups} className="tabular-nums text-white">0%</span>
                    </span>
                </div>

                {/* The gags, one after another (stacked in one cell so the line never jumps), then where it all began */}
                <div className="mt-4 grid place-items-center text-center text-[14.5px] font-bold" style={{ color: ON_CONTAINER }}>
                    {JOKES.map((joke, i) => (
                        <p key={joke} className="rewind-joke [grid-area:1/1]" style={{ "--delay": `${RUN_FROM + 100 + i * JOKE_MS}ms`, "--dur": `${JOKE_MS}ms` } as CSSProperties}>
                            {joke}
                        </p>
                    ))}
                    <p className="rewind-late font-mono [grid-area:1/1]" style={{ "--delay": `${RUN_FROM + 100 + JOKES.length * JOKE_MS}ms`, color: GOLD } as CSSProperties}>
                        {FINAL}
                    </p>
                </div>
            </div>

            <p className="rewind-late absolute bottom-5 left-0 right-0 text-center text-[12px] text-white/40" style={{ "--delay": "700ms" } as CSSProperties}>
                Press any key to skip <span className="text-white/25">(if you can find the any key)</span>
            </p>
        </div>
    );
}
