import { type CSSProperties, type MouseEvent, type PointerEvent, type Ref, useCallback, useEffect, useRef, useState } from "react";
import { FiArrowRight, FiPlay } from "react-icons/fi";
import { FaJava } from "react-icons/fa6";
import { K_PATH } from "../../components/logoPath.ts";
import AndroidHead from "../../components/AndroidHead.tsx";
import SplashParticles from "./SplashParticles.tsx";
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
/** Title under the icon: the name for the K logo, the technology for the others */
const FACE_TITLE: Record<Face, string> = { k: "KvRae", android: "Android", kotlin: "Kotlin", java: "Java" };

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
const STEP_MS = 1900; // long enough to read each logo's caption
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
function WavyProgress({ value, color, rgb, svgRef }: { value: number; color: string; rgb: string; svgRef: Ref<SVGSVGElement> }) {
    const width = 260;
    const filled = (width * value) / 100;
    const wave = `M0 6 Q6 1 12 6 ${Array.from({ length: Math.ceil((width + 48) / 12) }, (_, i) => `T${24 + i * 12} 6`).join(" ")}`;

    return (
        <div className="relative h-3" style={{ width }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
            <svg width={width} height="12" viewBox={`0 0 ${width} 12`} className="absolute inset-0 overflow-visible" aria-hidden>
                <line x1={Math.min(filled + 6, width)} y1="6" x2={width} y2="6" stroke={`rgba(${rgb},0.22)`} strokeWidth="3.5" strokeLinecap="round" className="transition-[stroke] duration-700" />
            </svg>
            {/* The filled part is revealed with a clip-path transition: repaints only, no layout per frame */}
            <div
                className="absolute -inset-y-1 left-0 right-0 transition-[clip-path] duration-700 ease-out"
                style={{ clipPath: `inset(0 ${(100 - value).toFixed(2)}% 0 0)` }}
            >
                {/* The wave scrolls on an HTML wrapper (GPU transform), not on the SVG path, which would re-layout each frame */}
                <div className="splash-wave mt-1">
                    <svg ref={svgRef} width={width + 48} height="12" viewBox={`0 0 ${width + 48} 12`} className="block overflow-visible" aria-hidden>
                        <path d={wave} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" className="transition-[stroke] duration-700" />
                    </svg>
                </div>
            </div>
        </div>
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
    const rootRef = useRef<HTMLDivElement>(null);
    // Caption that just left: it slides out while the new one slides in
    const [prevCaption, setPrevCaption] = useState<{ face: Face; id: number } | null>(null);

    // Pointer parallax: --px/--py in [-1, 1] drive the tilt, glare, grid and glow (no re-render)
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== "mouse" || reduced) return;
        const el = rootRef.current;
        if (!el) return;
        el.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };

    // Magnetic Launch button: the wrapper (button + halo ring) leans toward the cursor
    const magnet = (e: PointerEvent<HTMLButtonElement>) => {
        const wrap = e.currentTarget.parentElement;
        if (e.pointerType !== "mouse" || reduced || !wrap) return;
        const r = e.currentTarget.getBoundingClientRect();
        wrap.style.setProperty("--mx", `${((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1)}px`);
        wrap.style.setProperty("--my", `${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`);
    };
    const unmagnet = (e: PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.parentElement?.style.setProperty("--mx", "0px");
        e.currentTarget.parentElement?.style.setProperty("--my", "0px");
    };
    // Color washes: each logo change grows a circle of its tint from the icon over the previous one
    const [washes, setWashes] = useState<{ id: number; color: string; x: number; y: number }[]>([]);
    const barRef = useRef<SVGSVGElement>(null);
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

    const iconCenter = useCallback(() => {
        const r = iconRef.current?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
    }, []);

    const shownFace = useRef<Face>("k");
    useEffect(() => {
        if (face === shownFace.current) return;
        setPrevCaption({ face: shownFace.current, id: performance.now() });
        shownFace.current = face;
        const r = iconRef.current?.getBoundingClientRect();
        const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
        const y = r ? r.top + r.height / 2 : window.innerHeight * 0.42;
        // Keep the last two: the newest grows over the previous one, older ones are fully covered
        setWashes((w) => [...w.slice(-1), { id: performance.now(), color: FACE_BG[face], x, y }]);
        if (reduced) return;
        // The progress bar glows once in the new color (the particle burst lives in SplashParticles)
        barRef.current?.animate(
            [
                { filter: `drop-shadow(0 0 0 rgba(${FACE_RGB[face]},0))` },
                { filter: `drop-shadow(0 0 8px rgba(${FACE_RGB[face]},0.95))`, offset: 0.35 },
                { filter: `drop-shadow(0 0 0 rgba(${FACE_RGB[face]},0))` },
            ],
            { duration: 900, easing: "ease-out" }
        );
    }, [face, reduced]);
    const rgb = FACE_RGB[face];
    // One key per logo appearance: remounting replays the flip-in and the tile bump (steps -1 and 0 share the drawing K)
    const faceKey = ready ? "end" : step < 1 ? "start" : String(step);
    const progress = ready ? 100 : step < 0 ? 4 : Math.round(((step + 1) / (STEPS.length + 1)) * 100);
    const status = ready ? "Ready" : STEPS[Math.max(step, 0)].text;

    return (
        <div
            ref={rootRef}
            onPointerMove={onPointerMove}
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

            {/* Dot grid drifting slowly, shifted against the pointer for depth */}
            <div className="splash-grid pointer-events-none absolute -inset-16" aria-hidden>
                <div className="splash-grid-dots absolute -inset-7" />
            </div>

            {/* Particles: each logo has its own motion (canvas, see SplashParticles) */}
            {!reduced && <SplashParticles face={face} getOrigin={iconCenter} />}

            {/* Ambient glow per logo color, cross-fading as the logo changes */}
            {(Object.keys(FACE_RGB) as Face[]).map((f) => (
                <div key={f} className={`splash-parallax pointer-events-none absolute inset-0 transition-opacity duration-700 ${f === face ? "opacity-100" : "opacity-0"}`}>
                    <div
                        className={`splash-glow absolute left-1/2 top-[42%] h-[560px] w-[560px] rounded-full ${f === face ? "" : "[animation-play-state:paused]"}`}
                        style={{ background: `radial-gradient(circle, rgba(${FACE_RGB[f]},0.17) 0%, rgba(${FACE_RGB[f]},0) 65%)` }}
                    />
                </div>
            ))}

            <div className={`relative flex flex-col items-center ${exit ? "splash-exit-content" : ""}`}>
                {/* App icon with pulse rings */}
                <div ref={iconRef} className={`relative grid place-items-center ${exit ? "splash-exit-icon" : ""}`}>
                    <span className="splash-ring absolute h-28 w-28 rounded-[34%] border transition-colors duration-500" style={{ borderColor: `rgba(${rgb},0.4)` }} />
                    <span className="splash-ring absolute h-28 w-28 rounded-[34%] border transition-colors duration-500 [animation-delay:0.9s]" style={{ borderColor: `rgba(${rgb},0.3)` }} />
                    <div className="splash-tilt">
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
                        <span className="splash-glare pointer-events-none absolute inset-0 rounded-[34%]" aria-hidden />
                    </div>
                    </div>
                </div>

                {/* The title follows the logo (KvRae, Android, Kotlin, Java): old letters blur away as new ones rise in */}
                <h1
                    className="relative mt-9 flex h-[1.15em] items-center justify-center text-5xl font-extrabold tracking-tight text-white transition-[text-shadow] duration-700"
                    style={{ textShadow: `0 0 32px rgba(${rgb},0.45)` }}
                    aria-label={FACE_TITLE[face]}
                >
                    {prevCaption && prevCaption.face !== face && (
                        <span key={`out-${prevCaption.id}`} className="absolute inset-0 flex items-center justify-center" aria-hidden>
                            {FACE_TITLE[prevCaption.face].split("").map((ch, i) => (
                                <span key={i} className="splash-letter-out inline-block" style={{ animationDelay: `${i * 22}ms` }}>
                                    {ch}
                                </span>
                            ))}
                        </span>
                    )}
                    <span key={face} className="relative flex" aria-hidden>
                        {FACE_TITLE[face].split("").map((ch, i) => (
                            <span
                                key={i}
                                className="splash-rise splash-letter inline-block"
                                style={{ animationDelay: `${step < 1 ? 500 + i * 70 : 220 + i * 45}ms` }}
                            >
                                {ch}
                            </span>
                        ))}
                        {/* A band of the logo's color sweeps across the word */}
                        <span className="splash-shine pointer-events-none absolute inset-0" style={{ "--shine": `rgba(${rgb},0.95)` } as CSSProperties}>
                            {FACE_TITLE[face]}
                        </span>
                    </span>
                </h1>
                <div className="splash-rise relative mt-3 h-14 w-[min(28rem,100vw)] overflow-hidden px-6 sm:h-7 sm:w-[36rem]" style={{ animationDelay: "850ms" }}>
                    {prevCaption && prevCaption.face !== face && (
                        <p
                            key={`out-${prevCaption.id}`}
                            className="splash-caption-out absolute inset-x-6 top-0 text-center text-base font-medium leading-7 sm:text-lg"
                            style={{ color: FACE_CAPTION[prevCaption.face].color }}
                            aria-hidden
                        >
                            {FACE_CAPTION[prevCaption.face].text}
                        </p>
                    )}
                    <p
                        key={face}
                        className={`absolute inset-x-6 top-0 text-center text-base font-medium leading-7 sm:text-lg ${step < 1 ? "" : "splash-caption-in"}`}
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
                            <span className="splash-magnet relative inline-flex">
                            {/* Halo ring: animates transform/opacity only, so it stays on the compositor */}
                            <span className="splash-halo pointer-events-none absolute inset-0 rounded-full" aria-hidden />
                            <button
                                ref={launchRef}
                                type="button"
                                onClick={launch(primary.view)}
                                onPointerMove={magnet}
                                onPointerLeave={unmagnet}
                                className="splash-launch relative inline-flex overflow-hidden items-center gap-2.5 rounded-full bg-primary px-8 py-4 text-lg font-bold text-on-primary outline-none transition-transform hover:scale-[1.04] focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-95"
                            >
                                <FiPlay className="fill-current" /> {primary.label}
                            </button>
                            </span>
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
                            <WavyProgress value={progress} color={FACE_CAPTION[face].color} rgb={rgb} svgRef={barRef} />
                            <div className="mt-4 h-6 overflow-hidden">
                                {step >= 0 && (
                                    <p key={step} className="splash-step font-mono text-[14px] text-ide-muted">
                                        {status}
                                        <span className="ml-0.5" aria-hidden><span className="splash-dot">.</span><span className="splash-dot">.</span><span className="splash-dot">.</span></span>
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
