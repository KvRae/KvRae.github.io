import { type CSSProperties, useEffect, useRef } from "react";
import slice from "../../assets/cursors/slice.svg";
import { shapePath } from "../../utils/shapes.ts";
import { unlock } from "../../utils/achievements.ts";

/* App-level easter eggs (rendered inside the app root, so they follow the view's pointer):
   the Friday deploy check, the page-not-found screen, God mode's toast and the cat chasing a pizza slice. */

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Friday deploys ---------- */

export function FridayDialog({ onShip, onWait }: { onShip: () => void; onWait: () => void }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onWait();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onWait]);

    return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onWait}>
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="egg-friday-title"
                aria-describedby="egg-friday-text"
                className="egg-app-pop w-full max-w-md rounded-3xl border border-ide-border bg-ide-panel p-6 text-ide-text shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-4">
                    <span className="relative grid h-14 w-14 shrink-0 place-items-center" aria-hidden>
                        <svg viewBox="0 0 200 200" className="egg-app-spin absolute inset-0 h-full w-full">
                            <path d={shapePath("sunny")} className="fill-primary-container" />
                        </svg>
                        <span className="relative text-2xl">🚀</span>
                    </span>
                    <h2 id="egg-friday-title" className="text-xl font-bold text-white">
                        Deploying on a Friday? 😬
                    </h2>
                </div>
                <p id="egg-friday-text" className="mt-4 text-[14px] leading-relaxed text-ide-muted">
                    The build is green, the weekend is close and nothing could possibly go wrong. Probably. You can still
                    walk away.
                </p>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                    <button
                        onClick={onWait}
                        className="rounded-full border border-ide-border px-4 py-2 text-[13.5px] font-semibold text-ide-text transition hover:bg-ide-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        Wait until Monday
                    </button>
                    <button
                        autoFocus
                        onClick={onShip}
                        className="rounded-full bg-primary px-4 py-2 text-[13.5px] font-bold text-on-primary transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ide-panel"
                    >
                        Ship it anyway
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- Toast ---------- */

/** A short note above the status bar; it hides itself (keyed by the caller so a new note restarts it) */
export function EggToast({ message, onDone }: { message: string; onDone: () => void }) {
    const doneRef = useRef(onDone);
    useEffect(() => {
        doneRef.current = onDone;
    });
    useEffect(() => {
        const id = window.setTimeout(() => doneRef.current(), 4000);
        return () => window.clearTimeout(id);
    }, [message]);
    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-10 z-[56] flex justify-center px-4">
            <p
                role="status"
                className="egg-app-toast max-w-md rounded-2xl bg-inverse-surface px-4 py-2.5 text-center text-[13.5px] font-medium text-inverse-on-surface shadow-2xl"
            >
                {message}
            </p>
        </div>
    );
}

/* ---------- Page not found ---------- */

/** "#Nope.kt" -> "Nope" (kept short and identifier-like for the fake stack trace) */
const activityName = (name: string) =>
    name.replace(/\.[a-z]+$/i, "").replace(/[^A-Za-z0-9_$.]/g, "").slice(0, 40) || "Unknown";

export function NotFoundScreen({ name, onProfile, onIde }: { name: string; onProfile: () => void; onIde: () => void }) {
    const activity = activityName(name);
    useEffect(() => unlock("not-found"), []);
    const trace = [
        `android.content.ActivityNotFoundException: Unable to find explicit activity class {tech.kvrae/${activity}};`,
        "    have you declared this activity in your AndroidManifest.xml?",
        "    at tech.kvrae.portfolio.Router.navigate(Router.kt:42)",
        "    at tech.kvrae.portfolio.DeepLinks.open(DeepLinks.kt:17)",
        "    at tech.kvrae.portfolio.MainActivity.onNewIntent(MainActivity.kt:88)",
        "    at tech.kvrae.coffee.Mug.refill(Mug.kt:404)",
        "    at tech.kvrae.portfolio.KvRaeApp.onCreate(KvRaeApp.kt:1)",
        "Caused by: java.lang.IllegalStateException: no page answers to this link",
        "    at tech.kvrae.portfolio.Links.resolve(Links.kt:7)",
        "    ... 12 more",
    ];
    return (
        <div className="fixed inset-0 z-[45] overflow-y-auto bg-ide-bg font-sans text-ide-text" role="dialog" aria-modal="true" aria-labelledby="egg-404-title">
            {/* A large shape turning slowly in the corner, as on the splash */}
            <svg viewBox="0 0 200 200" className="egg-app-spin pointer-events-none fixed -right-24 -top-24 h-80 w-80 opacity-60" aria-hidden>
                <path d={shapePath("cookie9")} className="fill-primary-container" />
            </svg>
            <div className="relative mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-6 px-4 py-10">
                <div className="egg-app-pop">
                    <p className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-primary">Error 404</p>
                    <h1 id="egg-404-title" className="mt-1 text-3xl font-extrabold text-white sm:text-4xl">
                        This page doesn't exist.
                    </h1>
                    <p className="mt-2 text-[15px] text-ide-muted">
                        The link may have a typo, or the page has moved. Everything else is still here.
                    </p>
                </div>

                {/* The fake crash, as the IDE's Logcat would show it */}
                <div className="egg-app-pop overflow-hidden rounded-2xl border border-ide-border bg-ide-panel shadow-2xl" style={{ animationDelay: "80ms" }}>
                    <div className="flex items-center gap-2 border-b border-ide-border px-3 py-2 text-[12.5px] text-ide-muted">
                        <span className="h-2.5 w-2.5 rounded-full bg-error" aria-hidden />
                        Logcat <span className="text-ide-gutter">·</span> <span className="font-mono">FATAL EXCEPTION: main</span>
                    </div>
                    <pre className="overflow-x-auto p-3 font-mono text-[12.5px] leading-[1.7]" aria-label="Error details">
                        {trace.map((line, i) => (
                            <div
                                key={i}
                                className={`egg-app-line ${i === 0 || line.startsWith("Caused") ? "text-error" : line.includes("coffee") ? "text-syn-num" : "text-ide-muted"}`}
                                style={{ animationDelay: `${160 + i * 60}ms` }}
                            >
                                {line}
                            </div>
                        ))}
                    </pre>
                </div>

                <div className="egg-app-pop flex flex-wrap gap-3" style={{ animationDelay: "200ms" }}>
                    <button
                        autoFocus
                        onClick={onProfile}
                        className="rounded-full bg-primary px-5 py-2.5 text-[14px] font-bold text-on-primary transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ide-bg"
                    >
                        Back to the portfolio
                    </button>
                    <button
                        onClick={onIde}
                        className="rounded-full border border-ide-border px-5 py-2.5 text-[14px] font-semibold text-ide-text transition hover:bg-ide-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        Open the IDE
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- The cat chases a pizza slice ---------- */

const INK = "#3B2410";
const FUR = "url(#egg-cat-fur)";

/** The site's ginger cat head (as the Profile pointer, upright), for the chase */
export function CatHead({ size = 64 }: { size?: number }) {
    return (
        <svg viewBox="-18 -19 36 36" width={size} height={size} aria-hidden>
            <defs>
                <linearGradient id="egg-cat-fur" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#FFC56B" />
                    <stop offset="1" stopColor="#EE8A2E" />
                </linearGradient>
            </defs>
            <path d="M-9.4 -3.6 L-5.8 -16 L-2.2 -9.6 Z" fill={FUR} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M-7.6 -5.4 L-5.7 -12.6 L-3.7 -8.8 Z" fill="#F7A1B0" />
            <path d="M9.4 -3.6 L5.8 -16 L2.2 -9.6 Z" fill={FUR} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M7.6 -5.4 L5.7 -12.6 L3.7 -8.8 Z" fill="#F7A1B0" />
            <ellipse cx="0" cy="0" rx="10.4" ry="9.4" fill={FUR} stroke={INK} strokeWidth="1.2" />
            <path d="M-2 -9 L-1.6 -6.2 M0 -9.3 L0 -6 M2 -9 L1.6 -6.2" stroke="#C96A1C" strokeWidth=".9" strokeLinecap="round" />
            <ellipse cx="0" cy="4.6" rx="4.4" ry="3.2" fill="#FFE9C7" />
            <ellipse cx="-6.4" cy="3.4" rx="1.6" ry="1" fill="#F7A1B0" opacity=".85" />
            <ellipse cx="6.4" cy="3.4" rx="1.6" ry="1" fill="#F7A1B0" opacity=".85" />
            {/* Eyes on the prize: looking right, towards the slice */}
            <ellipse cx="-3.2" cy="-0.6" rx="1.5" ry="2.1" fill={INK} />
            <ellipse cx="4.4" cy="-0.6" rx="1.5" ry="2.1" fill={INK} />
            <circle cx="-2.6" cy="-1.3" r=".6" fill="#fff" />
            <circle cx="5" cy="-1.3" r=".6" fill="#fff" />
            <path d="M-1 2.6 L1 2.6 L0 3.7 Z" fill="#E5607A" stroke={INK} strokeWidth=".55" strokeLinejoin="round" />
            {/* Open mouth, ready to chomp */}
            <ellipse cx="0" cy="5.4" rx="1.4" ry="1.1" fill={INK} />
            <g stroke={INK} strokeWidth=".5" strokeLinecap="round" opacity=".75">
                <path d="M-4.6 4.2 L-13 3.2" /><path d="M-4.6 5.4 L-12.6 6.6" />
                <path d="M4.6 4.2 L13 3.2" /><path d="M4.6 5.4 L12.6 6.6" />
            </g>
        </svg>
    );
}

/**
 * God mode's one-off: a pizza slice dashes across the screen with the cat hopping after it; the cat catches it near
 * the right edge (a chomp, a "nom" and crumbs), then trots off. Transform and opacity only; skipped with reduced motion.
 */
export function CatChase({ onDone }: { onDone: () => void }) {
    const doneRef = useRef(onDone);
    useEffect(() => {
        doneRef.current = onDone;
    });
    useEffect(() => {
        if (reducedMotion()) return doneRef.current();
        const id = window.setTimeout(() => doneRef.current(), 3400);
        return () => window.clearTimeout(id);
    }, []);
    return (
        <div className="egg-app-chase pointer-events-none fixed inset-0 z-[85] overflow-hidden" aria-hidden>
            <div className="egg-app-chase-lane">
                <div className="egg-app-chase-pizza">
                    <div className="egg-app-chase-spin">
                        <img src={slice} alt="" width={44} height={44} draggable={false} />
                    </div>
                </div>
                <div className="egg-app-chase-cat">
                    <div className="egg-app-chase-hop">
                        <CatHead />
                    </div>
                </div>
                <div className="egg-app-chase-nom">
                    <span className="rounded-full bg-primary px-2.5 py-1 font-sans text-[14px] font-extrabold text-on-primary shadow-lg">nom!</span>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <span key={i} className="egg-app-crumb" style={{ "--i": i } as CSSProperties} />
                    ))}
                </div>
            </div>
        </div>
    );
}
