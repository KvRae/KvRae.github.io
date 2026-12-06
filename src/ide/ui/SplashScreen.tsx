import { type CSSProperties, type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { FiArrowRight, FiPlay } from "react-icons/fi";
import { FaJava } from "react-icons/fa6";
import { K_PATH } from "../../components/logoPath.ts";
import AndroidHead from "../../components/AndroidHead.tsx";
import { about, profile } from "../../utils/content.ts";
import { FILES } from "../files.tsx";
import type { ViewChoice } from "../../overview/WelcomeDialog.tsx";

const kotlinCount = FILES.filter((f) => f.lang === "kotlin").length;

type Face = "k" | "android" | "kotlin" | "java";

/** Each loading step shows a logo on the icon; the glow and tile take that logo's color */
const STEPS: { text: string; face: Face }[] = [
    { text: "Loading project", face: "k" },
    { text: "Syncing Gradle dependencies", face: "android" },
    { text: `Compiling ${kotlinCount} Kotlin files`, face: "kotlin" },
    { text: "Linking Java libraries", face: "java" },
    { text: "Booting Phone API 35", face: "android" },
];

const FACE_RGB: Record<Face, string> = {
    k: "244,206,20",
    android: "61,220,132",
    kotlin: "127,82,255",
    java: "231,111,0",
};

/** Caption under the name: it changes with the logo on the icon, in that logo's color */
const FACE_CAPTION: Record<Face, { text: string; color: string }> = {
    k: { text: profile.tagline, color: "#f4ce14" },
    android: { text: "Native apps for phones, foldables and tablets", color: "#3ddc84" },
    kotlin: { text: "Written in Kotlin, with Jetpack Compose UIs", color: "#b69cff" },
    java: { text: "Fluent in Java, from legacy code to Kotlin", color: "#ffa552" },
};

/** The splash's starting background: the Replay intro close fades into it */
export const SPLASH_BG = "#15130a";

/** Deep backgrounds tinted with each logo's color: the screen washes into them as the logo changes */
const FACE_BG: Record<Face, string> = {
    k: SPLASH_BG,
    android: "#06190f",
    kotlin: "#120a28",
    java: "#1e1005",
};

const ENTRANCE_MS = 1100; // icon spring + K draw before the steps start
const STEP_MS = 900;
const EXIT_MS = 850;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Kotlin mark (the language's gradient "K" square), used to show the stack while loading */
function KotlinMark({ className }: { className: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
            <defs>
                <linearGradient id="splash-kotlin" x1="24" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="#E44857" />
                    <stop offset="0.47" stopColor="#C711E1" />
                    <stop offset="1" stopColor="#7F52FF" />
                </linearGradient>
            </defs>
            <path d="M24 24H0V0h24L12 12Z" fill="url(#splash-kotlin)" />
        </svg>
    );
}

function FaceLogo({ face, draw }: { face: Face; draw: boolean }) {
    switch (face) {
        case "android":
            return <AndroidHead className="h-14 w-14" />;
        case "kotlin":
            return <KotlinMark className="h-11 w-11" />;
        case "java":
            return <FaJava className="h-14 w-14 text-[#E76F00]" />;
        default:
            return (
                <svg viewBox="0 0 127 131" className="h-14 w-14" aria-hidden>
                    {/* First time the K draws itself; when it comes back at the end it's simply there */}
                    <path d={K_PATH} pathLength={1} className={draw ? "splash-k" : ""} fill={draw ? undefined : "#f4ce14"} />
                </svg>
            );
    }
}

/** Material 3 "expressive"-style wavy progress: animated wave for the done part, flat track for the rest. */
function WavyProgress({ value }: { value: number }) {
    const width = 260;
    const filled = (width * value) / 100;
    const wave = `M0 6 Q6 1 12 6 ${Array.from({ length: Math.ceil((width + 48) / 12) }, (_, i) => `T${24 + i * 12} 6`).join(" ")}`;

    return (
        <svg width={width} height="12" viewBox={`0 0 ${width} 12`} className="overflow-visible" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
            <defs>
                <clipPath id="splash-wave-clip">
                    <rect x="0" y="0" height="12" width={filled} className="transition-[width] duration-700 ease-out" />
                </clipPath>
            </defs>
            <line x1={Math.min(filled + 6, width)} y1="6" x2={width} y2="6" stroke="#3b3d42" strokeWidth="3.5" strokeLinecap="round" className="transition-all duration-700 ease-out" />
            <g clipPath="url(#splash-wave-clip)">
                <path d={wave} fill="none" stroke="#f4ce14" strokeWidth="3.5" strokeLinecap="round" className="splash-wave" />
            </g>
        </svg>
    );
}

export interface SplashChoice {
    label: string;
    view: ViewChoice;
}

interface SplashScreenProps {
    /** The big Launch button at the end */
    primary: SplashChoice;
    /** Optional quieter link under it (e.g. the recruiter overview) */
    secondary?: SplashChoice;
    /** Called as soon as a choice is made, so the right view is already underneath the reveal */
    onLaunch: (view: ViewChoice) => void;
    onDone: (view: ViewChoice) => void;
}

/**
 * Launch screen: the app icon springs in and the K draws itself, then the icon flips through
 * the stack (Android, Kotlin, Java) while a wavy progress bar fills. At the end a Launch button
 * opens a circular reveal onto the site. Clicking or pressing a key while loading jumps to the end.
 */
export default function SplashScreen({ primary, secondary, onLaunch, onDone }: SplashScreenProps) {
    const reduced = prefersReducedMotion();
    const [step, setStep] = useState(-1); // -1: entrance; STEPS.length: ready
    const [exit, setExit] = useState<{ view: ViewChoice; x: number; y: number; r: number } | null>(null);
    const launchRef = useRef<HTMLButtonElement>(null);
    const iconRef = useRef<HTMLDivElement>(null);
    const launchedRef = useRef(false);
    // Color washes: each logo change grows a circle of its tint from the icon over the previous one
    const [washes, setWashes] = useState<{ id: number; color: string; x: number; y: number }[]>([]);
    const ready = step >= STEPS.length;

    const skip = useCallback(() => setStep(STEPS.length), []);

    useEffect(() => {
        if (ready) return;
        const delay = step === -1 ? (reduced ? 100 : ENTRANCE_MS) : reduced ? 150 : STEP_MS;
        const id = setTimeout(() => setStep((s) => s + 1), delay);
        return () => clearTimeout(id);
    }, [step, ready, reduced]);

    const launchAt = useCallback(
        (view: ViewChoice, x: number, y: number) => {
            if (launchedRef.current) return;
            launchedRef.current = true;
            // Radius that just reaches the farthest corner, so the circle's pace is even on any screen
            const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
            setExit({ view, x, y, r: radius });
            onLaunch(view);
        },
        [onLaunch]
    );

    useEffect(() => {
        if (ready) {
            launchRef.current?.focus();
            // Enter launches wherever focus is (it may be lost to a click on the background);
            // a focused splash button keeps its own Enter/Space behaviour
            const onKey = (e: KeyboardEvent) => {
                if (e.key !== "Enter") return;
                const active = document.activeElement;
                if (active instanceof HTMLButtonElement && active.closest(".splash-root")) return;
                e.preventDefault();
                const r = launchRef.current?.getBoundingClientRect();
                launchAt(primary.view, r ? r.left + r.width / 2 : window.innerWidth / 2, r ? r.top + r.height / 2 : window.innerHeight / 2);
            };
            window.addEventListener("keydown", onKey);
            return () => window.removeEventListener("keydown", onKey);
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Tab") return;
            e.preventDefault();
            skip();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [ready, skip, launchAt, primary.view]);

    useEffect(() => {
        if (!exit) return;
        const id = setTimeout(() => onDone(exit.view), reduced ? 150 : EXIT_MS);
        return () => clearTimeout(id);
    }, [exit, reduced, onDone]);

    const launch = (view: ViewChoice) => (e: MouseEvent<HTMLElement>) => {
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        // Keyboard "clicks" report 0,0: open from the button's center instead
        launchAt(view, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    };

    const face: Face = ready || step < 0 ? "k" : STEPS[step].face;

    const shownFace = useRef<Face>("k");
    useEffect(() => {
        if (face === shownFace.current) return;
        shownFace.current = face;
        const r = iconRef.current?.getBoundingClientRect();
        const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
        const y = r ? r.top + r.height / 2 : window.innerHeight * 0.42;
        // Keep the last two: the newest grows over the previous one, older ones are fully covered
        setWashes((w) => [...w.slice(-1), { id: performance.now(), color: FACE_BG[face], x, y }]);
    }, [face]);
    const rgb = FACE_RGB[face];
    // One key per logo appearance: remounting replays the flip-in and the tile bump (steps -1 and 0 share the drawing K)
    const faceKey = ready ? "end" : step < 1 ? "start" : String(step);
    const progress = ready ? 100 : step < 0 ? 4 : Math.round(((step + 1) / (STEPS.length + 1)) * 100);
    const status = ready ? "Ready" : STEPS[Math.max(step, 0)].text;

    return (
        <div
            className={`splash-root fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden ${ready ? "" : "cursor-pointer"} ${
                exit ? "splash-reveal" : ""
            }`}
            style={{
                backgroundColor: FACE_BG.k,
                ...(exit ? ({ "--reveal-x": `${exit.x}px`, "--reveal-y": `${exit.y}px`, "--reveal-max": `${exit.r}px` } as CSSProperties) : {}),
            }}
            onClick={ready ? undefined : skip}
            role="status"
            aria-live="polite"
            aria-label={`Loading: ${status}`}
        >
            {washes.map((w) => (
                <div
                    key={w.id}
                    className="splash-wash pointer-events-none absolute inset-0"
                    style={{ backgroundColor: w.color, "--wx": `${w.x}px`, "--wy": `${w.y}px` } as CSSProperties}
                    aria-hidden
                />
            ))}

            {/* Ambient glow per logo color, cross-fading as the logo changes */}
            {(Object.keys(FACE_RGB) as Face[]).map((f) => (
                <div key={f} className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${f === face ? "opacity-100" : "opacity-0"}`}>
                    <div
                        className="splash-glow absolute left-1/2 top-[42%] h-[560px] w-[560px] rounded-full"
                        style={{ background: `radial-gradient(circle, rgba(${FACE_RGB[f]},0.17) 0%, rgba(${FACE_RGB[f]},0) 65%)` }}
                    />
                </div>
            ))}

            <div className={`relative flex flex-col items-center ${exit ? "splash-exit-content" : ""}`}>
                {/* App icon with pulse rings */}
                <div ref={iconRef} className={`relative grid place-items-center ${exit ? "splash-exit-icon" : ""}`}>
                    <span className="splash-ring absolute h-28 w-28 rounded-[34%] border transition-colors duration-500" style={{ borderColor: `rgba(${rgb},0.4)` }} />
                    <span className="splash-ring absolute h-28 w-28 rounded-[34%] border transition-colors duration-500 [animation-delay:0.9s]" style={{ borderColor: `rgba(${rgb},0.3)` }} />
                    <div
                        key={`tile-${faceKey}`}
                        className={`relative grid h-28 w-28 place-items-center rounded-[34%] border bg-gradient-to-br from-white/[0.07] via-black/30 to-black/50 transition-[border-color,box-shadow] duration-500 [perspective:600px] ${
                            step < 0 ? "splash-icon" : "splash-tile-bump"
                        }`}
                        style={{ borderColor: `rgba(${rgb},0.3)`, boxShadow: `0 20px 60px -10px rgba(${rgb},0.4)` }}
                    >
                        <div key={faceKey} className={step < 1 ? "" : "splash-face-in"}>
                            <FaceLogo face={face} draw={step < 1} />
                        </div>
                    </div>
                </div>

                <h1 className="mt-9 flex text-5xl font-extrabold tracking-tight text-white" aria-label="KvRae">
                    {"KvRae".split("").map((ch, i) => (
                        <span key={i} className="splash-rise inline-block" style={{ animationDelay: `${500 + i * 70}ms` }} aria-hidden>
                            {ch}
                        </span>
                    ))}
                </h1>
                <div className="splash-rise mt-3 h-14 max-w-md overflow-hidden px-6 sm:h-7 sm:max-w-none" style={{ animationDelay: "850ms" }}>
                    <p
                        key={face}
                        className={`text-center text-base font-medium leading-7 sm:text-lg ${step < 1 ? "" : "splash-step"}`}
                        style={{ color: FACE_CAPTION[face].color }}
                        aria-live="polite"
                    >
                        {FACE_CAPTION[face].text}
                    </p>
                </div>

                {/* Progress while loading; the Launch button when ready */}
                <div className="mt-10 flex h-28 flex-col items-center">
                    {ready ? (
                        <div className="splash-rise flex flex-col items-center gap-4" style={{ animationDelay: "0ms" }}>
                            <button
                                ref={launchRef}
                                type="button"
                                onClick={launch(primary.view)}
                                className="splash-launch inline-flex items-center gap-2.5 rounded-full bg-primary px-8 py-4 text-lg font-bold text-on-primary outline-none transition-transform hover:scale-[1.04] focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-95"
                            >
                                <FiPlay className="fill-current" /> {primary.label}
                            </button>
                            {secondary && (
                                <button
                                    type="button"
                                    onClick={launch(secondary.view)}
                                    className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-base text-ide-muted underline-offset-4 hover:text-white hover:underline focus-visible:text-white focus-visible:outline-2 focus-visible:outline-primary"
                                >
                                    {secondary.label} <FiArrowRight />
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="splash-rise flex flex-col items-center" style={{ animationDelay: "950ms" }}>
                            <WavyProgress value={progress} />
                            <div className="mt-4 h-6 overflow-hidden">
                                {step >= 0 && (
                                    <p key={step} className="splash-step font-mono text-[14px] text-ide-muted">
                                        {status}
                                        <span className="splash-dots" />
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div
                className={`splash-rise absolute bottom-8 flex flex-col items-center gap-1 text-[13px] text-ide-gutter transition-opacity duration-200 ${exit ? "!opacity-0" : ""}`}
                style={{ animationDelay: "1400ms" }}
            >
                <span className="font-mono">{about.fullName.trim()} · portfolio.apk</span>
                <span>{ready ? "Press Enter to launch" : "Tap or press any key to skip"}</span>
            </div>
        </div>
    );
}
