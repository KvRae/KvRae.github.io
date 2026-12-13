import { type CSSProperties, type MouseEvent, type PointerEvent, type Ref, useCallback, useEffect, useRef, useState } from "react";
import VibeRole from "../../components/VibeRole.tsx";
import { FiArrowRight, FiAward, FiBriefcase, FiCheckCircle, FiCode, FiFileText, FiMail, FiMapPin, FiStar, FiUsers } from "react-icons/fi";
import type { IconType } from "react-icons";
import { FaJava } from "react-icons/fa6";
import { MdLaptop, MdPhoneAndroid, MdPhoneIphone } from "react-icons/md";
import { K_PATH } from "../../components/logoPath.ts";
import AndroidHead from "../../components/AndroidHead.tsx";
import SplashParticles from "./SplashParticles.tsx";
import ModeMini from "./ModePreview.tsx";
import { about, currentRole, profile } from "../../utils/content.ts";
import { FILES } from "../files.tsx";
import { type ShapeName, shapePath } from "../../utils/shapes.ts";
import { coverRadius, revealHole, shapeKeyframes } from "../../utils/shapeReveal.ts";
import type { ViewChoice } from "../../overview/WelcomeDialog.tsx";

const kotlinCount = FILES.filter((f) => f.lang === "kotlin").length;

type Face = "k" | "android" | "kotlin" | "java" | "kmp";

/** Each loading step shows a logo on the icon; the glow and tile take that logo's color */
const STEPS: { text: string; face: Face }[] = [
    { text: "Loading project", face: "k" },
    { text: `Compiling ${kotlinCount} Kotlin files`, face: "kotlin" },
    { text: "Linking Java libraries", face: "java" },
    { text: "Building the native Android app", face: "android" },
    { text: "Sharing code across platforms", face: "kmp" },
];

const FACE_RGB: Record<Face, string> = {
    k: "244,206,20",
    android: "61,220,132",
    kotlin: "127,82,255",
    java: "231,111,0",
    kmp: "199,17,225",
};

/** Caption under the name: it changes with the logo on the icon, in that logo's color */
/** Title under the icon: the name for the K logo, the technology for the others */
const FACE_TITLE: Record<Face, string> = { k: "KvRae", android: "Android", kotlin: "Kotlin", java: "Java", kmp: "KMP" };

const FACE_CAPTION: Record<Face, { text: string; color: string }> = {
    k: { text: profile.tagline, color: "#f4ce14" },
    android: { text: "Native apps for phones, foldables and tablets", color: "#3ddc84" },
    kotlin: { text: "Written in Kotlin, with Jetpack Compose UIs", color: "#b69cff" },
    java: { text: "Comfortable in Java codebases, moving them to Kotlin", color: "#ffa552" },
    kmp: { text: "Learning Kotlin Multiplatform and starting to build with it", color: "#e58cff" },
};

/**
 * Tonal tile behind each logo, in the logo's own hue: a warm gold-tinted black for K, deep green for Android, light ones
 * for the dark marks (Kotlin, KMP), and a white Java cup on orange. Each keeps the logo at 3.3:1 or more.
 */
const FACE_TILE: Record<Face, string> = { k: "#332b12", android: "#0d6b3c", kotlin: "#efe7ff", java: "#d06300", kmp: "#f6e6ff" };

/** M3 Expressive: each logo sits on its own shape, and the icon changes shape with it */
const FACE_SHAPE: Record<Face, ShapeName> = { k: "cookie9", android: "flower", kotlin: "cookie4", java: "sunny", kmp: "squircle" };
const FACES = Object.keys(FACE_SHAPE) as Face[];

/** A shape as a CSS mask, so a plain div (gradient, glare) takes its outline without animating SVG geometry */
const shapeMask = (name: ShapeName): CSSProperties => {
    const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><path d='${shapePath(name)}'/></svg>`)}")`;
    return { maskImage: url, WebkitMaskImage: url, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" };
};
const MASKS = Object.fromEntries(FACES.map((f) => [f, shapeMask(FACE_SHAPE[f])])) as Record<Face, CSSProperties>;
const LOADER_SHAPES: ShapeName[] = ["cookie9", "flower", "cookie4", "sunny"];
const LOADER_MASKS = LOADER_SHAPES.map(shapeMask);

/**
 * M3 Expressive loading indicator: a shape that turns in springy quarter steps while it changes form. The forms
 * cross-fade (opacity) and the turn is a transform, so it stays on the compositor.
 */
export function LoadingIndicator({ color }: { color: string }) {
    return (
        <span className="splash-loader relative inline-block h-[18px] w-[18px] shrink-0" aria-hidden>
            {LOADER_MASKS.map((mask, i) => (
                <span key={i} className="splash-loader-shape absolute inset-0 transition-colors duration-700" style={{ ...mask, backgroundColor: color, animationDelay: `${i * 0.6}s` }} />
            ))}
        </span>
    );
}

/** The two ways in, presented as modes: who each one is for and what it shows */
const MODES: Record<ViewChoice, { icon: IconType; text: string; tag: string; shape: ShapeName; preview: string; previewText: string }> = {
    ide: {
        icon: FiCode,
        text: "My profile as an Android project: code, live phone previews, a terminal and a career log.",
        tag: "for developers",
        shape: "cookie9",
        preview: "An IDE",
        previewText: "Code, a live phone emulator and my career log",
    },
    overview: {
        icon: FiBriefcase,
        text: "The plain version: who I am, my apps, experience and how to reach me. No code, no jargon.",
        tag: "for everyone, keep it simple",
        shape: "flower",
        preview: "A one-page profile",
        previewText: "About me, my apps, experience and contact",
    },
};

/** The splash's starting background: the Replay intro close fades into it */
export const SPLASH_BG = "#15130a";

/** Deep backgrounds tinted with each logo's color: the screen washes into them as the logo changes */
const FACE_BG: Record<Face, string> = {
    k: SPLASH_BG,
    android: "#06190f",
    kotlin: "#120a28",
    java: "#1e1005",
    kmp: "#1b0820",
};

const ENTRANCE_MS = 1100; // icon spring + K draw before the steps start
const STEP_MS = 1900; // long enough to read each logo's caption
const K_EXTRA_MS = 700; // the K step also holds KvRae → Karam and its job title, so the real one can be read
export const REVEAL_AT = 1250; // the mode's colour fills the screen and plays its moment, then the view opens
export const EXIT_MS = 850;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Kotlin mark (the language's gradient "K" square), used to show the stack while loading */
/** The K title's two names: the alias, then the first name it decrypts into after each glitch */
const K_NAMES = [FACE_TITLE.k, about.fullName.trim().split(/\s+/)[0]];
const DECRYPT_GLYPHS = "0101010110#$%&@<>/\\*+=?";
const DECRYPT_START = 280; // the glitch burst is over
const DECRYPT_TICK = 55;
const DECRYPT_SETTLE = 220; // the first letter locks in, then one more every DECRYPT_STEP
const DECRYPT_STEP = 110;
/** Once back on the alias, it decrypts into the real name again after this long, so the joke title only flashes by */
const ALIAS_HOLD = 1100;

/**
 * The KvRae title: glitches every few seconds (CSS, `splash-glitch-*`), and right after each glitch decrypts into the
 * other name (KvRae → Karam → KvRae…). The real name holds through two glitches, the alias only briefly (`ALIAS_HOLD`).
 * Letters flicker through binary and symbols in the mono font, then lock in from left to right. The glitch animation's own start/iteration events drive it, so the two stay in step; the scramble
 * frames are written straight to the letters, so the component re-renders only once per name.
 */
function GlitchName({ names, rgb, letterDelay, onName }: { names: string[]; rgb: string; letterDelay: (i: number) => number; onName: (index: number) => void }) {
    const [index, setIndex] = useState(0);
    // The caption under the title follows the name shown (the alias gets its joke job title)
    useEffect(() => onName(index), [index, onName]);
    const letters = useRef<(HTMLSpanElement | null)[]>([]);
    const timer = useRef(0);
    useEffect(() => () => clearTimeout(timer.current), []);
    const shown = names[index];
    // The real name holds through every other glitch; the alias gets only a short beat before decrypting back
    const started = useRef(false);
    const skipped = useRef(false);
    const aliasTimer = useRef(0);
    const decryptRef = useRef(() => {});

    const decrypt = () => {
        const next = (index + 1) % names.length;
        const target = names[next];
        if (target.length !== shown.length) return setIndex(next); // the scramble swaps letters in place
        clearTimeout(timer.current);
        const begin = performance.now() + DECRYPT_START;
        const frame = () => {
            const t = performance.now() - begin;
            let done = true;
            target.split("").forEach((ch, i) => {
                const el = letters.current[i];
                if (!el) return;
                if (t >= DECRYPT_SETTLE + i * DECRYPT_STEP) {
                    el.textContent = ch;
                    el.removeAttribute("data-scramble");
                } else {
                    done = false;
                    el.textContent = DECRYPT_GLYPHS[Math.floor(Math.random() * DECRYPT_GLYPHS.length)];
                    el.setAttribute("data-scramble", "");
                }
            });
            if (done) setIndex(next);
            else timer.current = window.setTimeout(frame, DECRYPT_TICK);
        };
        timer.current = window.setTimeout(frame, DECRYPT_START);
    };
    decryptRef.current = decrypt;
    useEffect(() => {
        if (index !== 0 || !started.current) return;
        aliasTimer.current = window.setTimeout(() => decryptRef.current(), ALIAS_HOLD);
        return () => clearTimeout(aliasTimer.current);
    }, [index]);
    const onGlitch = (e: { animationName: string }) => {
        if (e.animationName !== "splash-glitch-host") return;
        if (index !== 0) {
            skipped.current = !skipped.current;
            if (skipped.current) return;
        }
        started.current = true;
        decrypt();
    };

    return (
        <span className="splash-glitch-host relative flex" aria-hidden onAnimationStart={onGlitch} onAnimationIteration={onGlitch}>
            {shown.split("").map((ch, i) => (
                <span
                    key={i}
                    ref={(el) => {
                        letters.current[i] = el;
                    }}
                    className="splash-rise splash-letter splash-decrypt inline-block"
                    style={{ animationDelay: `${letterDelay(i)}ms` }}
                >
                    {ch}
                </span>
            ))}
            {/* Colour-split slices that jump sideways during the glitch (transform/opacity only) */}
            {(["a", "b", "c"] as const).map((layer) => (
                <span key={layer} className={`splash-glitch splash-glitch-${layer} pointer-events-none absolute inset-0`}>
                    {shown}
                </span>
            ))}
            {/* A band of the logo's color sweeps across the word */}
            <span className="splash-shine pointer-events-none absolute inset-0" style={{ "--shine": `rgba(${rgb},0.95)` } as CSSProperties}>
                {shown}
            </span>
        </span>
    );
}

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
            return <FaJava className="h-14 w-14 text-white" />;
        case "kmp":
            // Kotlin, shared across phones and desktop (generic device icons, no platform logos)
            return (
                <span className="flex flex-col items-center gap-1.5">
                    <KotlinMark className="h-8 w-8" />
                    <span className="flex gap-1 text-[#5b2bd8]">
                        <MdPhoneAndroid size={14} />
                        <MdPhoneIphone size={14} />
                        <MdLaptop size={14} />
                    </span>
                </span>
            );
        default:
            return (
                <svg viewBox="0 0 127 131" className="h-14 w-14" aria-hidden>
                    {/* First time the K draws itself; when it comes back at the end it's simply there */}
                    <path d={K_PATH} pathLength={1} className={draw ? "splash-k" : ""} fill={draw ? undefined : "#f4ce14"} />
                </svg>
            );
    }
}

type BgStyle = "fill" | "outline" | "dots";
/** Background shapes: position and size (vmin), depth for the pointer parallax, and how each one drifts */
const BG_SHAPES: { shape: ShapeName; style: BgStyle; x: string; y: string; size: number; d: number; t: number; dx: number; dy: number; rot: number }[] = [
    { shape: "cookie9", style: "fill", x: "-9%", y: "-14%", size: 46, d: 10, t: 16, dx: 24, dy: 18, rot: 50 },
    { shape: "flower", style: "outline", x: "80%", y: "-10%", size: 34, d: 18, t: 13, dx: -20, dy: 26, rot: -45 },
    { shape: "sunny", style: "dots", x: "76%", y: "58%", size: 50, d: 8, t: 18, dx: -18, dy: -24, rot: 30 },
    { shape: "squircle", style: "fill", x: "-12%", y: "64%", size: 40, d: 14, t: 15, dx: 22, dy: -16, rot: -35 },
    { shape: "cookie4", style: "outline", x: "10%", y: "36%", size: 13, d: 26, t: 11, dx: 14, dy: 20, rot: 90 },
    { shape: "flower", style: "fill", x: "84%", y: "34%", size: 9, d: 30, t: 9, dx: -12, dy: 16, rot: -120 },
    { shape: "sunny", style: "outline", x: "30%", y: "84%", size: 11, d: 22, t: 12, dx: 18, dy: -12, rot: 80 },
    { shape: "cookie9", style: "dots", x: "22%", y: "2%", size: 15, d: 20, t: 14, dx: -14, dy: 18, rot: -60 },
];
const BG_MASKS = BG_SHAPES.map((b) => shapeMask(b.shape));

/**
 * M3 Expressive backdrop: big shapes at the edges in three styles (tonal fill, outline, dot pattern), tinted with the
 * current logo's colour. They drift and turn slowly and move against the pointer at different depths.
 * Only transforms and opacity animate; the colour changes once per logo.
 */
function BackgroundShapes({ rgb }: { rgb: string }) {
    return (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
            {BG_SHAPES.map((b, i) => (
                <div
                    key={i}
                    className="splash-bg-depth absolute"
                    style={{ left: b.x, top: b.y, width: `${b.size}vmin`, height: `${b.size}vmin`, "--d": b.d } as CSSProperties}
                >
                    <div className="splash-bg-in absolute inset-0" style={{ "--in": `${150 + i * 90}ms` } as CSSProperties}>
                        <div
                            className="splash-bg-drift absolute inset-0"
                            style={{ "--t": `${b.t}s`, "--dx": `${b.dx}px`, "--dy": `${b.dy}px`, "--rot": `${b.rot}deg`, "--delay": `${-i * 1.7}s` } as CSSProperties}
                        >
                            {b.style === "outline" ? (
                                <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full overflow-visible">
                                    <path d={shapePath(b.shape)} fill="none" stroke={`rgba(${rgb},0.3)`} strokeWidth={2} vectorEffect="non-scaling-stroke" className="transition-[stroke] duration-700" />
                                </svg>
                            ) : (
                                <div
                                    className="absolute inset-0 transition-[background-color] duration-700"
                                    style={{
                                        ...BG_MASKS[i],
                                        ...(b.style === "fill"
                                            ? { backgroundColor: `rgba(${rgb},0.075)` }
                                            : { backgroundImage: `radial-gradient(rgba(${rgb},0.32) 1.4px, transparent 1.8px)`, backgroundSize: "14px 14px" }),
                                    }}
                                />
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

/** What bursts out of each mode's card: code for developers, résumé icons for the simple view */
const CODE_TOKENS = ["{ }", "</>", "fun", "val", "@Composable", "=>", "()", "suspend", "Flow<T>", "import", ";", "[ ]", "class", "it", "::", "?:", "launch", "remember"];
const HR_ICONS: IconType[] = [FiBriefcase, FiFileText, FiAward, FiMail, FiStar, FiUsers, FiCheckCircle, FiMapPin];
const COMMAND = "./gradlew :portfolio:launch";

/**
 * Launch transition, before the circle opens onto the view: the mode's shape grows from its card and fills the
 * screen in the card's colour. Developer mode is gold, with code bursting out and a build command typed in a
 * terminal; Simple mode is paper, with résumé icons bursting out and a résumé card rising in.
 */
export function LaunchFill({ view, x, y }: { view: ViewChoice; x: number; y: number }) {
    const dev = view === "ide";
    // Big enough that the shape's innermost edge clears the farthest corner. The shape is drawn 200px wide (outer
    // radius 100); a fixed divisor left the deeper flower short of the far corner, so the page showed there.
    const fillShape: ShapeName = dev ? "cookie9" : "flower";
    const fillScale = coverRadius(fillShape, x, y) / 100;
    const count = dev ? CODE_TOKENS.length : 16;
    const tokens = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
        const dist = Math.min(window.innerWidth, window.innerHeight) * (0.3 + ((i * 37) % 30) / 100);
        return { i, bx: Math.cos(angle) * dist, by: Math.sin(angle) * dist, br: ((i * 53) % 70) - 35, delay: 140 + (i % 6) * 45 };
    });
    const ink = dev ? "#3a3000" : "#1d1b16";

    return (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
            <div className="splash-fill absolute" style={{ left: x, top: y, width: 200, height: 200, "--fill-s": fillScale.toFixed(2) } as CSSProperties}>
                <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible">
                    <path d={shapePath(fillShape)} fill={dev ? "#f4ce14" : "#f6f1e4"} />
                </svg>
            </div>
            {tokens.map((tk) => {
                const Icon = HR_ICONS[tk.i % HR_ICONS.length];
                return (
                    <span
                        key={tk.i}
                        className="splash-burst absolute"
                        style={{ left: x, top: y, color: ink, "--bx": `${tk.bx}px`, "--by": `${tk.by}px`, "--br": `${tk.br}deg`, "--delay": `${tk.delay}ms` } as CSSProperties}
                    >
                        {dev ? (
                            <span className={`font-mono font-bold whitespace-nowrap ${tk.i % 3 === 0 ? "text-2xl" : "text-base opacity-70"}`}>{CODE_TOKENS[tk.i]}</span>
                        ) : (
                            <span className="relative grid h-11 w-11 place-items-center">
                                <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
                                    <path d={shapePath(LOADER_SHAPES[tk.i % LOADER_SHAPES.length])} fill={["#e7dcbf", "#d9e6d2", "#e9d6df", "#d7e0ee"][tk.i % 4]} />
                                </svg>
                                <Icon size={18} className="relative" />
                            </span>
                        )}
                    </span>
                );
            })}
            {/* Flex, not a grid: a grid track grows to the card's nowrap text, which pushed the résumé card off a phone */}
            <div className="absolute inset-0 flex items-center justify-center px-6">
                {dev ? (
                    <div className="splash-center-in w-[min(26rem,100%)] overflow-hidden rounded-[28px] bg-[#1d1a0b] text-left shadow-2xl" style={{ "--delay": "260ms" } as CSSProperties}>
                        <div className="flex items-center gap-1.5 px-4 pt-3.5 pb-2">
                            {["#ff6b5f", "#f4ce14", "#3ddc84"].map((c) => (
                                <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c }} />
                            ))}
                            <span className="ml-2 font-mono text-[11.5px] text-white/40">terminal</span>
                        </div>
                        <div className="px-4 pb-4 font-mono text-[14px] leading-7">
                            <p className="whitespace-nowrap text-white">
                                <span className="text-[#f4ce14]">$ </span>
                                {COMMAND.split("").map((ch, i) => (
                                    <span key={i} className="splash-type" style={{ "--delay": `${380 + i * 16}ms` } as CSSProperties}>
                                        {ch}
                                    </span>
                                ))}
                                <span className="splash-caret ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-[#f4ce14]" />
                            </p>
                            <p className="splash-type text-[#3ddc84]" style={{ "--delay": `${380 + COMMAND.length * 16 + 120}ms` } as CSSProperties}>
                                BUILD SUCCESSFUL <span className="text-white/45">in 0.8s</span>
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="splash-center-in w-[min(20rem,100%)] rounded-[28px] bg-white p-5 text-left text-[#1d1b16] shadow-2xl" style={{ "--delay": "260ms" } as CSSProperties}>
                        <div className="flex items-center gap-3">
                            <span className="relative grid h-12 w-12 shrink-0 place-items-center text-[#6d5e00]">
                                <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
                                    <path d={shapePath("cookie9")} fill="#f4ce14" />
                                </svg>
                                <FiFileText size={20} className="relative" />
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-lg font-extrabold tracking-tight">{about.fullName.trim()}</p>
                                <p className="truncate text-sm text-[#5c5647]">{profile.headline ?? profile.tagline}</p>
                            </div>
                        </div>
                        {[92, 74, 84, 58].map((w, i) => (
                            <span
                                key={i}
                                className="splash-line-in mt-3 block h-2.5 rounded-full bg-[#ece5d3]"
                                style={{ width: `${w}%`, "--delay": `${420 + i * 90}ms` } as CSSProperties}
                            />
                        ))}
                        <div className="mt-4 flex gap-2">
                            {["Experience", "Apps", "Skills"].map((label, i) => (
                                <span key={label} className="splash-center-in rounded-full bg-[#f3ecd9] px-2.5 py-1 text-xs font-semibold" style={{ "--delay": `${620 + i * 80}ms` } as CSSProperties}>
                                    {label}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/** Material 3 Expressive wavy progress: animated wave for the done part, flat track for the rest, stop dot at the end. */
function WavyProgress({ value, color, rgb, svgRef }: { value: number; color: string; rgb: string; svgRef: Ref<SVGSVGElement> }) {
    const width = 260;
    const filled = (width * value) / 100;
    const wave = `M0 6 Q6 1 12 6 ${Array.from({ length: Math.ceil((width + 48) / 12) }, (_, i) => `T${24 + i * 12} 6`).join(" ")}`;

    return (
        <div className="relative h-3" style={{ width }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
            <svg width={width} height="12" viewBox={`0 0 ${width} 12`} className="absolute inset-0 overflow-visible" aria-hidden>
                <line x1={Math.min(filled + 6, width)} y1="6" x2={width} y2="6" stroke={`rgba(${rgb},0.22)`} strokeWidth="4" strokeLinecap="round" className="transition-[stroke] duration-700" />
                {/* M3 stop indicator: where the bar ends */}
                <circle cx={width - 2} cy="6" r="2" fill={color} className="transition-[fill] duration-700" />
            </svg>
            {/* The filled part is revealed with a clip-path transition: repaints only, no layout per frame */}
            <div
                className="absolute -inset-y-1 left-0 right-0 transition-[clip-path] duration-700 ease-out"
                style={{ clipPath: `inset(0 ${(100 - value).toFixed(2)}% 0 0)` }}
            >
                {/* The wave scrolls on an HTML wrapper (GPU transform), not on the SVG path, which would re-layout each frame */}
                <div className="splash-wave mt-1">
                    <svg ref={svgRef} width={width + 48} height="12" viewBox={`0 0 ${width + 48} 12`} className="block overflow-visible" aria-hidden>
                        <path d={wave} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" className="transition-[stroke] duration-700" />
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
    /** Optional quieter link under it (e.g. the simple overview) */
    secondary?: SplashChoice;
    /** Called as soon as a choice is made, so the right view is already underneath the reveal */
    onLaunch: (view: ViewChoice) => void;
    onDone: (view: ViewChoice) => void;
}

/**
 * Launch screen (M3 Expressive): the app icon springs in on a cookie shape and the K draws itself, then the icon
 * flips through the stack (Kotlin, Java, Android, KMP), changing shape with each logo, while a wavy progress bar fills. At the end a Launch button
 * opens a circular reveal onto the site. Clicking or pressing a key while loading jumps to the end.
 */
export default function SplashScreen({ primary, secondary, onLaunch, onDone }: SplashScreenProps) {
    const reduced = prefersReducedMotion();
    const [step, setStep] = useState(-1); // -1: entrance; STEPS.length: ready
    // The launch: the mode fills the screen from (x, y), then (reveal) a circle opens from the centre onto the view
    const [exit, setExit] = useState<{ view: ViewChoice; x: number; y: number; reveal: boolean } | null>(null);
    const launchRef = useRef<HTMLButtonElement>(null);
    const iconRef = useRef<HTMLDivElement>(null);
    const launchedRef = useRef(false);
    const rootRef = useRef<HTMLDivElement>(null);
    // Caption that just left: it slides out while the new one slides in
    const [prevCaption, setPrevCaption] = useState<{ face: Face; id: number } | null>(null);
    // Which K name is showing (0: KvRae, 1: Karam), for the caption under it
    const [kName, setKName] = useState(0);
    const kCaption = kName === 0 ? about.aliasRole : (currentRole?.role ?? about.role);
    // What leaves when the logo changes is what was on screen (for K: the name and title it had got to)
    const outTitle = (f: Face) => (f === "k" ? K_NAMES[kName] : FACE_TITLE[f]);
    const outCaption = (f: Face) => (f === "k" ? kCaption : FACE_CAPTION[f].text);

    // Pointer parallax: --px/--py in [-1, 1] drive the tilt, glare, grid and glow (no re-render)
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== "mouse" || reduced) return;
        const el = rootRef.current;
        if (!el) return;
        el.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };

    // Magnetic mode cards: the wrapper leans a little toward the cursor
    const magnet = (e: PointerEvent<HTMLButtonElement>) => {
        const wrap = e.currentTarget.parentElement;
        if (e.pointerType !== "mouse" || reduced || !wrap) return;
        const r = e.currentTarget.getBoundingClientRect();
        wrap.style.setProperty("--mx", `${((e.clientX - r.left - r.width / 2) * 0.06).toFixed(1)}px`);
        wrap.style.setProperty("--my", `${((e.clientY - r.top - r.height / 2) * 0.1).toFixed(1)}px`);
    };
    const unmagnet = (e: PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.parentElement?.style.setProperty("--mx", "0px");
        e.currentTarget.parentElement?.style.setProperty("--my", "0px");
    };
    // Color washes: each logo change grows a circle of its tint from the icon over the previous one
    const [washes, setWashes] = useState<{ id: number; color: string; x: number; y: number; shape: ShapeName }[]>([]);
    const barRef = useRef<SVGSVGElement>(null);
    const ready = step >= STEPS.length;

    const skip = useCallback(() => setStep(STEPS.length), []);

    useEffect(() => {
        if (ready) return;
        const delay = step === -1 ? (reduced ? 100 : ENTRANCE_MS) : reduced ? 150 : STEP_MS + (step === 0 ? K_EXTRA_MS : 0);
        const id = setTimeout(() => setStep((s) => s + 1), delay);
        return () => clearTimeout(id);
    }, [step, ready, reduced]);

    const launchAt = useCallback(
        (view: ViewChoice, x: number, y: number) => {
            if (launchedRef.current) return;
            launchedRef.current = true;
            setExit({ view, x, y, reveal: false });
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
        if (!exit.reveal) {
            const id = setTimeout(() => setExit({ ...exit, reveal: true }), reduced ? 0 : REVEAL_AT);
            return () => clearTimeout(id);
        }
        const id = setTimeout(() => onDone(exit.view), reduced ? 150 : EXIT_MS);
        return () => clearTimeout(id);
    }, [exit, reduced, onDone]);

    // The reveal: a hole in the mode's shape (cookie for the IDE, flower for the profile) opens from the centre,
    // where the terminal or résumé card sits, turning as it grows until the splash is gone
    useEffect(() => {
        if (!exit?.reveal || reduced || !rootRef.current) return;
        revealHole(rootRef.current, exit.view === "ide" ? "cookie9" : "flower", window.innerWidth / 2, window.innerHeight / 2, EXIT_MS);
    }, [exit?.reveal, exit?.view, reduced]);

    // Hovering a mode card swaps its text for a miniature of the screen it opens (fade); each hover replays it
    const [hovered, setHovered] = useState<{ view: ViewChoice | null; id: number }>({ view: null, id: 0 });
    const showPreview = (view: ViewChoice) => (e: PointerEvent<HTMLElement>) => {
        // Same condition as the mini's CSS (sm:[@media(hover:hover)]): otherwise the text fades out with nothing in its place
        if (e.pointerType !== "mouse" || launchedRef.current || !window.matchMedia("(hover: hover) and (min-width: 40rem)").matches) return;
        setHovered((h) => (h.view === view ? h : { view, id: h.id + 1 }));
    };
    const hidePreview = () => setHovered((h) => (h.view ? { ...h, view: null } : h));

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
        setWashes((w) => [...w.slice(-1), { id: performance.now(), color: FACE_BG[face], x, y, shape: FACE_SHAPE[face] }]);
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
            className={`splash-root fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden ${ready ? "" : "cursor-pointer"}`}
            style={{ backgroundColor: FACE_BG.k }}
            onClick={ready ? undefined : skip}
            role="status"
            aria-live="polite"
            aria-label={`Loading: ${status}`}
        >
            {washes.map((w) => (
                <div
                    key={w.id}
                    ref={(el) => {
                        // The new tint grows from the icon in the logo's own M3 Expressive shape, turning as it goes
                        if (!el || el.dataset.washed) return;
                        el.dataset.washed = "1"; // non-empty: the ref runs again on every render
                        const anim = el.animate(shapeKeyframes({ shape: w.shape, x: w.x, y: w.y, from: 0, to: coverRadius(w.shape, w.x, w.y), turn: 100 }), {
                            duration: 1100,
                            easing: "cubic-bezier(0.2, 0, 0, 1)",
                            fill: "forwards",
                        });
                        // Once it covers the screen it becomes a plain layer and the washes under it go: a finished
                        // clip-path animation left filling can be redrawn mid-way by Chrome (e.g. when the caption
                        // blurs), which flashed the previous logo's tint (KMP purple) on the final screen
                        anim.onfinish = () => {
                            el.style.clipPath = "none";
                            anim.cancel();
                            setWashes((ws) => ws.filter((x) => x.id >= w.id));
                        };
                    }}
                    className="splash-wash pointer-events-none absolute inset-0"
                    style={{ backgroundColor: w.color }}
                    aria-hidden
                />
            ))}

            {/* M3 Expressive shapes drifting at the edges, shifted against the pointer for depth */}
            <BackgroundShapes rgb={rgb} />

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

            {/* Centred in the space above the footer, which stays in the flow so the mode cards never run into it on a phone */}
            <div className={`relative my-auto flex flex-col items-center pt-6 [@media(max-height:720px)]:pt-2 ${exit ? "splash-exit-content" : ""}`}>
                {/* App icon: the logo on an M3 Expressive shape that changes with it, with pulse rings in that shape */}
                <div ref={iconRef} className={`relative grid place-items-center max-sm:[zoom:0.8] [@media(max-height:720px)]:[zoom:0.6] ${exit ? "splash-exit-icon" : ""}`}>
                    {[0, 1].map((n) => (
                        <span key={n} className="splash-ring absolute h-32 w-32" style={{ animationDelay: `${0.7 + n * 0.9}s` }} aria-hidden>
                            {/* A static outline: only this HTML wrapper scales, the SVG itself never animates */}
                            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full overflow-visible">
                                <path d={shapePath(FACE_SHAPE[face])} fill="none" stroke={`rgba(${rgb},${n ? 0.3 : 0.45})`} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                            </svg>
                        </span>
                    ))}
                    <div className="splash-tilt">
                        <div key={`tile-${faceKey}`} className={`relative grid h-32 w-32 place-items-center [perspective:600px] ${step < 0 ? "splash-icon" : "splash-tile-bump"}`}>
                            {/* Soft glow in the logo's color */}
                            <span className="absolute inset-3 rounded-full blur-2xl transition-[background-color] duration-500" style={{ backgroundColor: `rgba(${rgb},0.35)` }} aria-hidden />
                            {/* The shapes turn slowly; the current logo's shape fades in over the last one, in its tonal colour
                                (FACE_TILE) with a soft highlight */}
                            <span className="splash-shape-spin absolute inset-0" aria-hidden>
                                {FACES.map((f) => (
                                    <span
                                        key={f}
                                        className={`absolute inset-0 transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${f === face ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
                                        style={{
                                            ...MASKS[f],
                                            background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.16), transparent 58%), ${FACE_TILE[f]}`,
                                        }}
                                    />
                                ))}
                            </span>
                            <div key={faceKey} className={`relative ${step < 1 ? "" : "splash-face-in"}`}>
                                <FaceLogo face={face} draw={step < 1} />
                            </div>
                            <span className="splash-glare pointer-events-none absolute inset-0" style={MASKS[face]} aria-hidden />
                        </div>
                    </div>
                </div>

                {/* The title follows the logo (KvRae, Android, Kotlin, Java): old letters blur away as new ones rise in */}
                <h1
                    className="relative mt-6 flex h-[1.15em] sm:mt-9 [@media(max-height:720px)]:mt-4 items-center justify-center text-5xl font-extrabold tracking-[-0.03em] text-white sm:text-6xl transition-[text-shadow] duration-700"
                    style={{ textShadow: `0 0 32px rgba(${rgb},0.45)` }}
                    aria-label={FACE_TITLE[face]}
                >
                    {prevCaption && prevCaption.face !== face && (
                        <span key={`out-${prevCaption.id}`} className="absolute inset-0 flex items-center justify-center" aria-hidden>
                            {outTitle(prevCaption.face).split("").map((ch, i) => (
                                <span key={i} className="splash-letter-out inline-block" style={{ animationDelay: `${i * 22}ms` }}>
                                    {ch}
                                </span>
                            ))}
                        </span>
                    )}
                    {face === "k" ? (
                        <GlitchName key={face} names={K_NAMES} rgb={rgb} letterDelay={(i) => (step < 1 ? 500 + i * 70 : 220 + i * 45)} onName={setKName} />
                    ) : (
                        <span key={face} className="relative flex" aria-hidden>
                            {FACE_TITLE[face].split("").map((ch, i) => (
                                <span key={i} className="splash-rise splash-letter inline-block" style={{ animationDelay: `${step < 1 ? 500 + i * 70 : 220 + i * 45}ms` }}>
                                    {ch}
                                </span>
                            ))}
                            {/* A band of the logo's color sweeps across the word */}
                            <span className="splash-shine pointer-events-none absolute inset-0" style={{ "--shine": `rgba(${rgb},0.95)` } as CSSProperties}>
                                {FACE_TITLE[face]}
                            </span>
                        </span>
                    )}
                </h1>
                <div className="splash-rise relative mt-3 h-14 w-[min(28rem,100vw)] overflow-hidden px-6 sm:w-[38rem]" style={{ animationDelay: "850ms" }}>
                    {prevCaption && prevCaption.face !== face && (
                        <p
                            key={`out-${prevCaption.id}`}
                            className="splash-caption-out absolute inset-x-6 top-0 text-center text-base font-medium leading-7 sm:text-lg"
                            style={{ color: FACE_CAPTION[prevCaption.face].color }}
                            aria-hidden
                        >
                            {outCaption(prevCaption.face)}
                        </p>
                    )}
                    <p
                        key={face}
                        className={`absolute inset-x-6 top-0 text-center text-base font-medium leading-7 sm:text-lg ${step < 1 ? "" : "splash-caption-in"}`}
                        style={{ color: FACE_CAPTION[face].color }}
                        aria-live="polite"
                    >
                        {face === "k" ? (
                            // KvRae gets the joke job title, Karam the real one; they cross-fade like the names
                            <span className="avatar-name">
                                <span data-on={kName === 0} aria-hidden={kName !== 0}><VibeRole side /></span>
                                <span data-on={kName !== 0} aria-hidden={kName === 0}>{currentRole?.role ?? about.role}</span>
                            </span>
                        ) : (
                            FACE_CAPTION[face].text
                        )}
                    </p>
                </div>

                {/* Progress while loading; the modes to launch into when ready */}
                <div className="mt-6 flex min-h-28 flex-col items-center sm:mt-10 [@media(max-height:720px)]:mt-3">
                    {ready ? (
                        /* Two ways in, as modes: the primary one is filled gold (Enter picks it), the other tonal */
                        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-stretch">
                            {[primary, ...(secondary ? [secondary] : [])].map((choice, i) => {
                                const mode = MODES[choice.view];
                                const main = i === 0;
                                return (
                                    <span key={choice.view} className="splash-rise splash-magnet relative flex" style={{ animationDelay: `${i * 90}ms` }}>
                                        <button
                                            ref={main ? launchRef : undefined}
                                            type="button"
                                            onClick={launch(choice.view)}
                                            onPointerMove={magnet}
                                            onPointerEnter={showPreview(choice.view)}
                                            onPointerLeave={(e) => {
                                                unmagnet(e);
                                                hidePreview();
                                            }}
                                            className={`splash-mode m3x-press group relative flex w-[min(19rem,calc(100vw-3rem))] overflow-hidden rounded-[32px] p-4 pr-5 text-left outline-none hover:scale-[1.03] active:rounded-[22px] focus-visible:ring-4 focus-visible:ring-primary/40 sm:p-5 ${
                                                main ? "splash-launch bg-primary text-on-primary" : "bg-white/[0.07] text-white ring-1 ring-white/10 hover:bg-white/[0.11]"
                                            }`}
                                        >
                                            {/* The whole card, or on hover a mini preview of the screen it opens with a line saying what
                                                it is, in the same spot (cross-fade) */}
                                            <span className="mode-swap grid w-full">
                                                {/* Phones: icon and title on one row, the text below at full width; wider: icon above the text */}
                                                <span className="mode-swap-text grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 sm:flex sm:flex-col sm:items-start sm:gap-4" data-on={hovered.view !== choice.view}>
                                                    <span className="relative grid h-11 w-11 shrink-0 place-items-center sm:h-14 sm:w-14">
                                                        <svg viewBox="0 0 200 200" className={`m3x-wiggle absolute inset-0 h-full w-full ${main ? "fill-on-primary/15" : "fill-white/10"}`} aria-hidden>
                                                            <path d={shapePath(mode.shape)} />
                                                        </svg>
                                                        <mode.icon size={22} className="relative" />
                                                    </span>
                                                    <span className="min-w-0 flex-1 max-sm:contents">
                                                        <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
                                                            {choice.label}
                                                            <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
                                                        </span>
                                                        <span className={`col-span-2 mt-2 block text-sm leading-5 sm:mt-1 [@media(max-height:720px)]:text-[13px] [@media(max-height:720px)]:leading-[18px] ${main ? "text-on-primary/80" : "text-ide-muted"}`}>{mode.text}</span>
                                                        <span className={`mt-2 hidden items-center gap-1.5 rounded-full px-2 py-0.5 font-mono sm:inline-flex text-[11.5px] ${main ? "bg-on-primary/10" : "bg-white/[0.06] text-ide-muted"}`}>
                                                            {mode.tag}
                                                        </span>
                                                    </span>
                                                </span>
                                                <span className="mode-swap-mini hidden flex-col gap-2.5 sm:[@media(hover:hover)]:flex" data-on={hovered.view === choice.view} aria-hidden>
                                                    <span className="relative aspect-[2/1] w-full shrink-0 overflow-hidden rounded-[18px]">
                                                        <span className="absolute inset-0">
                                                            {hovered.view === choice.view && <ModeMini view={choice.view} playKey={hovered.id} />}
                                                        </span>
                                                    </span>
                                                    <span className="block shrink-0 px-1 pb-1">
                                                        <span className="flex items-center gap-1.5 text-[15px] font-extrabold leading-5 tracking-tight">
                                                            <mode.icon size={14} />
                                                            {mode.preview}
                                                        </span>
                                                        <span className={`block text-[12.5px] leading-4 ${main ? "text-on-primary/75" : "text-ide-muted"}`}>{mode.previewText}</span>
                                                    </span>
                                                </span>
                                            </span>
                                        </button>
                                    </span>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="splash-rise flex flex-col items-center" style={{ animationDelay: "950ms" }}>
                            <WavyProgress value={progress} color={FACE_CAPTION[face].color} rgb={rgb} svgRef={barRef} />
                            <div className="mt-4 h-7 overflow-hidden">
                                {step >= 0 && (
                                    <p key={step} className="splash-step flex items-center gap-2.5 font-mono text-[14px] text-ide-muted">
                                        <LoadingIndicator color={FACE_CAPTION[face].color} />
                                        {status}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {exit && !reduced && <LaunchFill view={exit.view} x={exit.x} y={exit.y} />}

            <div
                className={`splash-rise relative flex shrink-0 flex-col items-center gap-1 pb-8 pt-4 text-[13px] text-ide-gutter transition-opacity duration-200 ${exit ? "!opacity-0" : ""}`}
                style={{ animationDelay: "1400ms" }}
            >
                <span className="font-mono">{about.fullName.trim()} · portfolio.apk</span>
                {/* No Enter key to press on a touch screen */}
                <span className={ready ? "[@media(hover:none)]:hidden" : ""}>{ready ? `Press Enter for ${primary.label.toLowerCase()}` : "Tap or press any key to skip"}</span>
            </div>
        </div>
    );
}
