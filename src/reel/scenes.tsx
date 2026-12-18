import type { CSSProperties, ReactNode } from "react";
import type { IconType } from "react-icons";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { MdCheck, MdEmojiEvents, MdLanguage, MdLock, MdMap, MdPalette, MdPlace, MdPlayArrow, MdPublic, MdSchedule, MdSync, MdTerminal, MdVideocam, MdWifi, MdWifiOff } from "react-icons/md";
import { Shape } from "../ide/phone/shapes.tsx";
import { clipTo, TONE_CLASS, toneAt } from "../ide/phone/tones.ts";
import { ACHIEVEMENT_BY_ID, ACHIEVEMENT_TOTAL, type AchievementId } from "../utils/achievements.ts";
import { about, asset, profile } from "../utils/content.ts";
import { type ShapeName, shapePath } from "../utils/shapes.ts";
import { clamp01, ease, leave, mix, pop, prog, rand, rise, spring } from "./motion.ts";
import {
    APPS,
    COMPANY,
    COUNTRIES,
    HOMEPAGE,
    JOURNEY,
    MISSION,
    MISSION_HIGHLIGHT_FROM,
    NAME,
    NOW_MONTH,
    OFFLINE_ROWS,
    ROLE,
    SINCE,
    SOCIALS,
    STACK_CLOUD,
    STACK_HEADLINE,
    STACK_TAGLINE,
    STATS,
} from "./script.ts";

/*
 * The intro reel's scenes: a 1920×1080 motion graphic about me. Each scene is a pure
 * function of its local time, and scenes open on the one before through a growing, turning M3 Expressive shape.
 * ReelStage draws a frame, ReelPlayer plays it on the site; scripts/build-reel.mjs renders it frame by frame to public/intro.mp4.
 */

export const REEL_W = 1920;
export const REEL_H = 1080;
/** How long a scene's opening shape takes to cover the one before */
export const REVEAL = 0.8;

interface SceneDef {
    id: string;
    /** Chapter name in the player */
    chapter: string;
    /** Plain text of what the scene says, for screen readers */
    text: string;
    dur: number;
    bg: string;
    /** Where the opening shape grows from, and which shape */
    origin: [number, number];
    shape: ShapeName;
    /** The scene shows the site's address itself, so no corner mark */
    noMark?: boolean;
    render: (t: number) => ReactNode;
}

/* ---------- Pieces ---------- */

/** A decorative shape at (x, y) (its centre), turning with time */
export function Deco({ name, x, y, size, turn = 0, className, style }: { name: ShapeName; x: number; y: number; size: number; turn?: number; className: string; style?: CSSProperties }) {
    return (
        <div className="absolute" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, ...style }}>
            <Shape name={name} className={`h-full w-full ${className}`} style={{ transform: `rotate(${turn}deg)` }} />
        </div>
    );
}

const OUTLINES = Object.fromEntries((["cookie9", "cookie4", "flower", "sunny", "squircle"] as ShapeName[]).map((n) => [n, shapePath(n)])) as Record<ShapeName, string>;

/** An outlined shape (M3 Expressive outline style) */
export function DecoOutline({ name, x, y, size, turn = 0, className, style }: { name: ShapeName; x: number; y: number; size: number; turn?: number; className: string; style?: CSSProperties }) {
    return (
        <svg viewBox="-4 -4 208 208" className={`absolute ${className}`} style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, ...style }} aria-hidden>
            <path d={OUTLINES[name]} fill="none" stroke="currentColor" strokeWidth={3} style={{ transform: `rotate(${turn}deg)`, transformOrigin: "100px 100px" }} />
        </svg>
    );
}

/** A picture clipped to an expressive shape */
export function ShapedImage({ src, size, shape = "cookie9", className = "", style }: { src: string; size: number; shape?: ShapeName; className?: string; style?: CSSProperties }) {
    return <img src={asset(src)} alt="" draggable={false} className={`object-cover ${className}`} style={{ width: size, height: size, ...clipTo(shape), ...style }} />;
}

/** Words that rise in one after another */
export function Words({ text, t, at, gap = 0.09, className = "", mark }: { text: string; t: number; at: number; gap?: number; className?: string; mark?: (i: number) => ReactNode }) {
    return (
        <>
            {text.split(" ").map((w, i) => (
                <span key={i} className={`relative inline-block ${className}`} style={rise(t, at + i * gap, 0.75, 70)}>
                    {mark?.(i)}
                    <span className="relative">{w}</span>
                    {" "}
                </span>
            ))}
        </>
    );
}

/** A pill chip */
export function Chip({ icon: Icon, children, className = "", style }: { icon?: IconType; children: ReactNode; className?: string; style?: CSSProperties }) {
    return (
        <span className={`inline-flex items-center gap-3 whitespace-nowrap rounded-full px-7 py-3 text-[30px] font-semibold ${className}`} style={style}>
            {Icon && <Icon size={34} />} {children}
        </span>
    );
}

/** Two texts in one spot, cross-fading on `swap` (0 → 1); the chip sizes to the wider */
function SwapText({ swap, from, to }: { swap: number; from: string; to: string }) {
    return (
        <span className="inline-grid">
            <span className="[grid-area:1/1]" style={{ opacity: 1 - swap }}>{from}</span>
            <span className="[grid-area:1/1]" style={{ opacity: swap, transform: `translateY(${(1 - swap) * 20}px)` }}>{to}</span>
        </span>
    );
}

/* ---------- 1. Hello ---------- */

const GLYPHS = "01<>/{}#$%&*+=?";
const SWAP_AT = 2.7; // the alias's joke title flashes by, owns up with a strike and an "Oops!", then the real name
const STRIKE_AT = 1.65;
const OOPS_AT = 1.85;

/** "KvRae" rises in, glitches, then decrypts into the full name, letter by letter (like the splash) */
function GlitchName({ t }: { t: number }) {
    const from = about.alias;
    const glitching = t > SWAP_AT - 0.45 && t < SWAP_AT + 0.55;
    if (t < SWAP_AT - 0.45) {
        return (
            <>
                {[...from].map((c, i) => (
                    <span key={i} className="inline-block" style={rise(t, 0.75 + i * 0.07, 0.8, 90)}>{c}</span>
                ))}
            </>
        );
    }
    const frame = Math.floor(t * 24);
    const letters = [...NAME].map((c, i) => {
        if (c === " ") return " ";
        const lockAt = SWAP_AT - 0.05 + i * 0.035;
        return t >= lockAt ? c : GLYPHS[Math.floor(rand(frame * 31 + i) * GLYPHS.length)];
    });
    const jitter = glitching ? (rand(frame) - 0.5) * 26 : 0;
    return (
        <span
            className="inline-block"
            style={{
                transform: `translateX(${jitter}px) skewX(${glitching ? (rand(frame + 7) - 0.5) * 14 : 0}deg)`,
                textShadow: glitching ? "-6px 0 rgba(255,60,90,.75), 6px 0 rgba(60,220,255,.75)" : undefined,
            }}
        >
            {letters.map((c, i) => (
                <span key={i} className={c !== [...NAME][i] ? "font-mono text-primary" : ""}>{c}</span>
            ))}
        </span>
    );
}

function SceneHello(t: number) {
    const swap = ease.emph(prog(t, SWAP_AT, 0.5));
    return (
        <>
            <DecoOutline name="flower" x={1760} y={130} size={420} turn={t * 10} className="text-primary/25" style={pop(t, 0.3)} />
            <Deco name="sunny" x={140} y={960} size={260} turn={-t * 14} className="fill-tertiary-container" style={pop(t, 0.5)} />
            <Deco name="cookie4" x={1830} y={980} size={180} turn={t * 20} className="fill-secondary-container" style={pop(t, 0.7)} />

            {/* Avatar: pixel KvRae, then the photo when the name decrypts */}
            <div className="absolute" style={{ left: 560 - 380, top: 540 - 380, width: 760, height: 760 }}>
                <div className="absolute inset-0" style={pop(t, 0, 1.2)}>
                    <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary/15" style={{ transform: `rotate(${-t * 8}deg)` }} />
                </div>
                <div className="absolute inset-[70px]" style={pop(t, 0.1, 1.1)}>
                    <Shape name="cookie9" className="absolute inset-0 h-full w-full fill-primary" style={{ transform: `rotate(${t * 14}deg)` }} />
                </div>
                <div className="absolute inset-[130px] grid place-items-center" style={pop(t, 0.25, 1.1)}>
                    <ShapedImage src={about.avatar} size={500} className="absolute bg-surface [image-rendering:pixelated]" style={{ opacity: 1 - swap }} />
                    <ShapedImage src={about.photo} size={500} className="absolute bg-primary-container" style={{ opacity: swap, transform: `scale(${mix(1.12, 1, swap)})` }} />
                </div>
            </div>

            <div className="absolute left-[990px] top-[300px] w-[880px]">
                <p className="text-[52px] font-semibold text-on-surface-variant" style={rise(t, 0.45)}>Hi, I'm</p>
                <h1 className="mt-2 whitespace-nowrap text-[132px] font-extrabold leading-[1.05] tracking-[-0.035em]">
                    <GlitchName t={t} />
                </h1>
                {/* The alias gets its joke title, the real name the real role */}
                <div className="relative mt-4 h-[64px] text-[50px] font-bold text-primary" style={rise(t, 1.2)}>
                    <span className="absolute whitespace-nowrap" style={{ opacity: 1 - swap }}>
                        {about.aliasRole}
                        {/* Owning up: struck through, then an "Oops!" sticker, before the real role takes over */}
                        <span className="absolute inset-x-[-8px] top-[54%] h-[7px] origin-left rounded-full bg-error" style={{ transform: `scaleX(${ease.emph(prog(t, STRIKE_AT, 0.35))})` }} />
                        <span
                            className="absolute -right-[96px] -top-[46px] rounded-full bg-error px-5 py-1.5 text-[32px] font-extrabold text-surface shadow-xl"
                            style={{ opacity: clamp01(prog(t, OOPS_AT, 0.12)), transform: `scale(${spring(prog(t, OOPS_AT, 0.8))}) rotate(${mix(-30, 8, spring(prog(t, OOPS_AT, 0.8)))}deg)` }}
                        >
                            Oops!
                        </span>
                    </span>
                    <span className="absolute whitespace-nowrap" style={{ opacity: swap, transform: `translateY(${(1 - swap) * 30}px)` }}>{ROLE}</span>
                </div>
                <div className="mt-10 flex flex-wrap gap-4">
                    {/* The alias's open-source org and localhost first, then the real job and city with the name */}
                    <Chip className="bg-secondary-container text-on-secondary-container" style={rise(t, 1.4)}>
                        <SwapText swap={swap} from={`at ${about.aliasCompany}`} to={COMPANY ? `at ${COMPANY}` : ""} />
                    </Chip>
                    <Chip icon={MdPlace} className="bg-surface-container-high" style={rise(t, 1.55)}>
                        <SwapText swap={swap} from={about.aliasLocation} to={about.location} />
                    </Chip>
                </div>
            </div>
        </>
    );
}

/* ---------- 2. Mission: apps that keep working offline ---------- */

const OFF_AT = 2.2;
const BACK_AT = 4.6;
const ROW_ICONS = [MdLock, MdSync, MdMap, MdVideocam];

function OfflinePhone({ t }: { t: number }) {
    const offline = t >= OFF_AT && t < BACK_AT;
    const banner = t >= OFF_AT ? spring(prog(t, t >= BACK_AT ? BACK_AT : OFF_AT, 0.7)) : 0;
    const Wifi = offline ? MdWifiOff : MdWifi;
    return (
        <div className="absolute left-[1300px] top-[110px] h-[860px] w-[440px] overflow-hidden rounded-[64px] border-[14px] border-on-primary bg-surface shadow-2xl" style={rise(t, 0.15, 0.9, 160)}>
            <div className="flex items-center justify-between px-9 pt-6 text-[24px] font-semibold text-on-surface">
                <span>9:41</span>
                <span key={String(offline)} className={offline ? "text-error" : ""} style={pop(t, t >= BACK_AT ? BACK_AT : t >= OFF_AT ? OFF_AT : 0, 0.6)}>
                    <Wifi size={32} />
                </span>
            </div>
            <div className="px-7 pt-8">
                <p className="text-[38px] font-extrabold tracking-tight text-on-surface">Today</p>
                {/* Offline banner, then "back online" */}
                <div className="mt-4 h-[64px]">
                    {t >= OFF_AT && (
                        <div
                            className={`flex h-full items-center gap-3 rounded-full px-6 text-[22px] font-bold ${offline ? "bg-error/20 text-error" : "bg-tertiary-container text-on-tertiary-container"}`}
                            style={{ transform: `scale(${banner})`, opacity: clamp01(banner * 2) }}
                        >
                            {offline ? <><MdWifiOff size={26} /> Offline · still working</> : <><MdCheck size={26} /> Back online · all synced</>}
                        </div>
                    )}
                </div>
                <ul className="mt-5 space-y-4">
                    {OFFLINE_ROWS.map((row, i) => {
                        const at = 0.9 + i * 0.85;
                        const queued = at >= OFF_AT && t < BACK_AT;
                        const Icon = ROW_ICONS[i % ROW_ICONS.length];
                        const tone = TONE_CLASS[toneAt(i)];
                        return (
                            <li key={row.label} className="flex items-center gap-4 rounded-[28px] bg-surface-container-high p-4" style={rise(t, at, 0.7, 40)}>
                                <span className={`relative grid h-[64px] w-[64px] shrink-0 place-items-center ${tone.text}`}>
                                    <Shape name={(["cookie9", "flower", "sunny", "squircle"] as const)[i % 4]} className={`absolute inset-0 h-full w-full ${tone.fill}`} style={{ transform: `rotate(${t * 20}deg)` }} />
                                    <Icon size={30} className="relative" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[23px] font-bold leading-7 text-on-surface">{row.label}</span>
                                    <span className="block text-[19px] text-on-surface-variant">{row.tech}</span>
                                </span>
                                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${queued ? "bg-surface-container-highest text-on-surface-variant" : "bg-primary text-on-primary"}`}>
                                    {queued ? <MdSchedule size={24} /> : <MdCheck size={24} style={{ transform: `scale(${t >= BACK_AT ? spring(prog(t, BACK_AT + i * 0.08, 0.6)) : 1})` }} />}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}

function SceneMission(t: number) {
    return (
        <>
            <Deco name="cookie4" x={1520} y={540} size={980} turn={t * 6} className="fill-on-primary/8" style={pop(t, 0.1, 1.4)} />
            <DecoOutline name="sunny" x={120} y={110} size={300} turn={-t * 12} className="text-on-primary/30" />
            <p className="absolute left-[130px] top-[220px] text-[40px] font-bold tracking-wide opacity-75" style={rise(t, 0.3)}>What I do</p>
            <h2 className="absolute left-[130px] top-[300px] w-[1080px] text-[104px] font-extrabold leading-[1.08] tracking-[-0.035em]">
                <Words
                    text={MISSION}
                    t={t}
                    at={0.5}
                    gap={0.1}
                    mark={(i) =>
                        i >= MISSION_HIGHLIGHT_FROM ? (
                            // Marker sweeping under the words that matter
                            <span
                                className="absolute inset-x-[-6px] bottom-[10px] h-[34px] origin-left rounded-full bg-on-primary/20"
                                style={{ transform: `scaleX(${ease.emph(prog(t, OFF_AT + 0.1 + (i - MISSION_HIGHLIGHT_FROM) * 0.12, 0.5))})` }}
                            />
                        ) : null
                    }
                />
            </h2>
            <OfflinePhone t={t} />
        </>
    );
}

/* ---------- 3. In numbers ---------- */

function SceneNumbers(t: number) {
    return (
        <>
            <DecoOutline name="cookie9" x={1800} y={120} size={360} turn={t * 9} className="text-outline-variant" />
            <p className="absolute left-[150px] top-[90px] text-[40px] font-bold text-primary" style={rise(t, 0.3)}>In numbers</p>
            <h2 className="absolute left-[150px] top-[150px] text-[84px] font-extrabold tracking-[-0.03em]" style={rise(t, 0.4)}>
                Building software since {SINCE}
            </h2>
            <div className="absolute left-[150px] top-[330px] flex gap-[60px]">
                {STATS.map((s, i) => {
                    const tone = TONE_CLASS[toneAt(i)];
                    const k = ease.emph(prog(t, 0.9 + i * 0.2, 1.5));
                    return (
                        <div key={s.label} className={`relative h-[420px] w-[500px] overflow-hidden rounded-[64px] p-12 ${tone.bg} ${tone.text}`} style={pop(t, 0.6 + i * 0.18)}>
                            <Shape
                                name={(["cookie9", "flower", "sunny"] as const)[i % 3]}
                                className="absolute -bottom-24 -right-24 h-[380px] w-[380px] fill-current opacity-10"
                                style={{ transform: `rotate(${t * 18 * (i % 2 ? -1 : 1)}deg)` }}
                            />
                            <p className="relative text-[200px] font-extrabold leading-none tracking-[-0.04em]">
                                {Math.round(s.to * k)}
                                {s.suffix}
                            </p>
                            <p className="relative mt-6 text-[40px] font-semibold leading-tight">{s.label}</p>
                        </div>
                    );
                })}
            </div>
            <div className="absolute left-[150px] top-[820px] flex items-center gap-4">
                <span className="mr-2 text-[34px] font-semibold text-on-surface-variant" style={rise(t, 2.4)}>Teams in</span>
                {COUNTRIES.map((c, i) => (
                    <Chip key={c} icon={MdPublic} className="bg-surface-container-highest" style={pop(t, 2.55 + i * 0.14, 0.8)}>{c}</Chip>
                ))}
            </div>
        </>
    );
}

/* ---------- 4. Journey: the jobs on a time line ---------- */

const AXIS_Y = 600;
const AXIS_X0 = 170;
const AXIS_X1 = 1750;
const DRAW_AT = 0.6;
const DRAW_DUR = 3.6;
const firstMonth = JOURNEY[0]?.month ?? NOW_MONTH;
const axisX = (month: number) => mix(AXIS_X0, AXIS_X1, (month - firstMonth) / Math.max(1, NOW_MONTH - firstMonth));
/** When the drawing line reaches x (inverse of the emphasized curve, by bisection) */
const reachAt = (x: number) => {
    const target = (x - AXIS_X0) / (AXIS_X1 - AXIS_X0);
    let lo = 0, hi = 1;
    for (let i = 0; i < 20; i++) {
        const m = (lo + hi) / 2;
        if (ease.emph(m) < target) lo = m;
        else hi = m;
    }
    return DRAW_AT + DRAW_DUR * hi;
};
/** Lanes alternate above and below the line, near then far, so close start dates never overlap */
const LANES = [-150, 150, -320, 320];

function SceneJourney(t: number) {
    const draw = ease.emph(prog(t, DRAW_AT, DRAW_DUR));
    const nowK = spring(prog(t, DRAW_AT + DRAW_DUR + 0.1, 0.9));
    const years: number[] = [];
    for (let y = JOURNEY[0]?.year ?? SINCE; y <= Math.floor(NOW_MONTH / 12); y++) years.push(y);
    return (
        <>
            <p className="absolute left-[150px] top-[70px] text-[40px] font-bold text-primary" style={rise(t, 0.2)}>Where I've worked</p>
            <h2 className="absolute left-[150px] top-[125px] text-[64px] font-extrabold tracking-[-0.03em]" style={rise(t, 0.3)}>
                From {SINCE} to today
            </h2>

            {/* The line and its years */}
            <div className="absolute h-[10px] rounded-full bg-surface-container-highest" style={{ left: AXIS_X0, top: AXIS_Y - 5, width: AXIS_X1 - AXIS_X0, opacity: clamp01(prog(t, 0.3, 0.4)) }} />
            <div className="absolute h-[10px] origin-left rounded-full bg-primary" style={{ left: AXIS_X0, top: AXIS_Y - 5, width: AXIS_X1 - AXIS_X0, transform: `scaleX(${draw})` }} />
            {years.map((y) => {
                const x = axisX(y * 12);
                if (x < AXIS_X0 - 1) return null;
                return (
                    <span key={y} className="absolute -translate-x-1/2 text-[22px] font-bold text-on-surface-variant" style={{ left: x, top: AXIS_Y + 18, ...rise(t, reachAt(x) - 0.1, 0.5, 14) }}>
                        {y}
                    </span>
                );
            })}

            {JOURNEY.map((job, i) => {
                const x = axisX(job.month);
                const at = reachAt(x);
                const lane = LANES[i % LANES.length];
                const up = lane < 0;
                const k = spring(prog(t, at, 0.8));
                const dim = job.current ? 1 : mix(1, 0.5, ease.emph(prog(t, DRAW_AT + DRAW_DUR, 0.6)));
                const cy = AXIS_Y + lane;
                return (
                    <div key={job.company + job.month} style={{ opacity: dim }}>
                        {/* Stem from the line to the logo */}
                        <div
                            className={`absolute w-[4px] bg-outline-variant ${up ? "origin-bottom" : "origin-top"}`}
                            style={{ left: x - 2, top: up ? cy : AXIS_Y, height: Math.abs(lane), transform: `scaleY(${ease.emph(prog(t, at, 0.5))})` }}
                        />
                        <div className="absolute h-[26px] w-[26px] rounded-full border-[5px] border-surface bg-primary" style={{ left: x - 13, top: AXIS_Y - 13, transform: `scale(${k})` }} />
                        <div className="absolute" style={{ left: x - 55, top: cy - 55, width: 110, height: 110, transform: `scale(${k})`, opacity: clamp01(k * 2) }}>
                            {job.current && (
                                <Shape name="sunny" className="absolute -inset-[28px] h-[166px] w-[166px] fill-primary" style={{ transform: `scale(${nowK}) rotate(${t * 30}deg)` }} />
                            )}
                            <ShapedImage src={job.logo} size={110} className="relative bg-surface-container-high" />
                        </div>
                        <div className="absolute w-[240px]" style={{ left: x - 120, top: up ? cy - 67 - (job.current ? 30 : 0) : cy + 62 + (job.current ? 30 : 0), transform: up ? "translateY(-100%)" : undefined }}>
                            <div className="text-center" style={rise(t, at + 0.1, 0.5, 16)}>
                                <p className="line-clamp-2 text-[22px] font-bold leading-7">{job.company}</p>
                                {!job.current && <p className="text-[18px] text-on-surface-variant">{job.year}</p>}
                            </div>
                        </div>
                        {job.current && (
                            // The current role, under the line at the far end, joined to its dot
                            <>
                                <div className="absolute w-[4px] origin-top bg-primary" style={{ left: x - 2, top: AXIS_Y, height: 90, transform: `scaleY(${nowK})` }} />
                                <div className="absolute origin-top-left" style={{ left: Math.min(x - 24, REEL_W - 360), top: AXIS_Y + 80, transform: `scale(${nowK})`, opacity: clamp01(nowK * 2) }}>
                                    <div className="w-[320px] rounded-[32px] bg-primary px-7 py-4 text-on-primary shadow-xl">
                                        <span className="block text-[20px] font-bold uppercase tracking-[0.12em] opacity-75">Now</span>
                                        <span className="block text-[26px] font-extrabold leading-8">{job.role}</span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                );
            })}
        </>
    );
}

/* ---------- 5. Apps ---------- */

const APP_DUR = 2.5;
const APP_SHAPES: ShapeName[] = ["cookie9", "flower", "sunny", "cookie4", "squircle"];

function SceneApps(t: number) {
    const index = Math.min(APPS.length - 1, Math.floor(t / APP_DUR));
    return (
        <>
            {/* A big shape behind the phone in each app's tone */}
            {APPS.map((app, i) => {
                const k = clamp01(prog(t, i * APP_DUR - 0.2, 0.6)) * (i === APPS.length - 1 ? 1 : 1 - clamp01(prog(t, (i + 1) * APP_DUR - 0.2, 0.6)));
                if (k <= 0) return null;
                return (
                    <Deco
                        key={app.name}
                        name={APP_SHAPES[i % APP_SHAPES.length]}
                        x={1490}
                        y={560}
                        size={860}
                        turn={t * 10}
                        className={TONE_CLASS[toneAt(i)].fill}
                        style={{ opacity: k, transform: `scale(${mix(0.85, 1, k)})` }}
                    />
                );
            })}

            {/* Phone with the app's screenshots */}
            <div className="absolute left-[1280px] top-[100px] h-[904px] w-[420px] overflow-hidden rounded-[60px] border-[14px] border-surface-container-highest bg-surface-container-lowest shadow-2xl" style={rise(t, 0.1, 0.9, 140)}>
                {APPS.map((app, i) => {
                    const local = t - i * APP_DUR;
                    if (local < -0.6 || local > APP_DUR + 0.6) return null;
                    const enter = i === 0 ? 1 : ease.emph(prog(local, -0.15, 0.55));
                    const second = app.screens.length > 1 ? ease.emph(prog(local, 1.25, 0.5)) : 0;
                    return (
                        <div key={app.name} className="absolute inset-0" style={{ transform: `translateY(${(1 - enter) * 100}%)` }}>
                            {app.screens.map((s, j) => (
                                <img
                                    key={s}
                                    src={asset(s)}
                                    alt=""
                                    className="absolute inset-0 h-full w-full object-cover object-top"
                                    style={{ transform: `translateX(${(j === 0 ? -second * 30 : (1 - second) * 100)}%)`, opacity: j === 0 ? 1 - second * 0.4 : 1 }}
                                />
                            ))}
                        </div>
                    );
                })}
            </div>

            {/* Group label: my own apps, then the ones built for companies */}
            <div className="absolute left-[140px] top-[110px] h-[64px]" style={rise(t, 0.2)}>
                {[...new Set(APPS.map((a) => a.group))].map((g) => {
                    const on = APPS[index].group === g;
                    return (
                        <Chip key={g} className="absolute bg-secondary-container text-on-secondary-container" style={{ opacity: on ? 1 : 0, transform: `translateY(${on ? 0 : -16}px)` }}>
                            {g}
                        </Chip>
                    );
                })}
            </div>

            {APPS.map((app, i) => {
                const at = i * APP_DUR;
                const local = t - at;
                if (local < -0.1 || (i < APPS.length - 1 && local > APP_DUR)) return null;
                const out = i < APPS.length - 1 ? leave(t, at + APP_DUR - 0.3, 0.3, -50) : null;
                const base = i === 0 ? 0.35 : -0.05;
                return (
                    <div key={app.name} className="absolute left-[140px] top-[230px] w-[1040px]" style={out ?? undefined}>
                        {app.icon && (
                            <div style={pop(local, base, 0.9)} className="origin-bottom-left">
                                <ShapedImage src={app.icon} size={170} shape={APP_SHAPES[i % APP_SHAPES.length]} className="bg-surface-container-high" />
                            </div>
                        )}
                        <h3 className="mt-8 text-[110px] font-extrabold leading-none tracking-[-0.035em]" style={rise(local, base + 0.1, 0.6, 60)}>{app.name}</h3>
                        <p className="mt-6 text-[46px] font-semibold leading-tight text-on-surface-variant" style={rise(local, base + 0.2, 0.6, 40)}>{app.description}</p>
                        <div className="mt-10 flex flex-wrap gap-4">
                            <Chip className="bg-primary text-on-primary" style={rise(local, base + 0.3, 0.6, 30)}>{app.owner}</Chip>
                            {app.stack.map((s, j) => (
                                <Chip key={s} className="border-[3px] border-outline-variant" style={rise(local, base + 0.38 + j * 0.06, 0.6, 30)}>{s}</Chip>
                            ))}
                        </div>
                    </div>
                );
            })}

            {/* Which app of how many */}
            <div className="absolute left-[140px] top-[960px] flex gap-3">
                {APPS.map((app, i) => (
                    <span key={app.name} className={`h-[14px] rounded-full ${i === index ? "bg-primary" : "bg-outline-variant"}`} style={{ width: i === index ? 64 : 14 }} />
                ))}
            </div>
        </>
    );
}

/* ---------- 6. Stack ---------- */

function SceneStack(t: number) {
    const n = STACK_CLOUD.length;
    return (
        <>
            {STACK_CLOUD.map((s, i) => {
                // One ring around the title, evenly spaced, slowly orbiting; every other chip outlined
                const ring = i % 2;
                const a = ((i / n) * 360 - 90 + t * 4) * (Math.PI / 180);
                const k = spring(prog(t, 0.9 + i * 0.06, 1.1));
                const x = 960 + Math.cos(a) * 770 * k;
                const y = 540 + Math.sin(a) * 440 * k;
                const tone = TONE_CLASS[toneAt(i)];
                return (
                    <span
                        key={s}
                        className={`absolute whitespace-nowrap rounded-full px-6 py-2.5 text-[28px] font-semibold ${ring ? "border-[3px] border-outline-variant text-on-surface" : `${tone.bg} ${tone.text}`}`}
                        style={{ left: x, top: y, transform: `translate(-50%, -50%) scale(${k})`, opacity: clamp01(k * 2) }}
                    >
                        {s}
                    </span>
                );
            })}
            <div className="absolute inset-x-0 top-[330px] text-center">
                {STACK_HEADLINE.map((w, i) => (
                    <p
                        key={w}
                        className={`text-[104px] font-extrabold leading-[1.1] tracking-[-0.035em] ${["text-primary", "text-on-surface", "text-tertiary"][i % 3]}`}
                        style={rise(t, 0.25 + i * 0.35, 0.7, 80)}
                    >
                        {w}
                    </p>
                ))}
                <p className="mt-6 text-[38px] font-semibold text-on-surface-variant" style={rise(t, 1.6)}>{STACK_TAGLINE}</p>
            </div>
        </>
    );
}

/* ---------- 7. The site: built to be played with ---------- */

/** The achievements that land in the trophy panel, and when (local seconds) */
const PLAY_CARDS: AchievementId[] = ["developer", "teapot", "material-you", "duck-talk"];
const PLAY_CARD_AT = PLAY_CARDS.map((_, i) => 1.5 + i * 0.6);
const PLAY_HEADLINE = "Built to be played with";
const PLAY_FEATURES: { icon: IconType; label: string }[] = [
    { icon: MdPlayArrow, label: "Run real apps" },
    { icon: MdTerminal, label: "Terminal tricks" },
    { icon: MdPalette, label: "Material You" },
    { icon: MdEmojiEvents, label: `${ACHIEVEMENT_TOTAL} achievements` },
];

function ScenePlay(t: number) {
    const found = PLAY_CARD_AT.filter((at) => t >= at + 0.25).length;
    return (
        <>
            <DecoOutline name="cookie9" x={1000} y={1090} size={300} turn={-t * 8} className="text-outline-variant/60" />
            <Deco name="sunny" x={1830} y={90} size={260} turn={t * 10} className="fill-tertiary-container" style={pop(t, 0.2, 1.2)} />

            {/* Left: what the site is */}
            <div className="absolute left-[140px] top-[250px] w-[840px]">
                <Chip icon={MdEmojiEvents} className="bg-tertiary-container text-on-tertiary-container" style={rise(t, 0.25)}>Not just a résumé</Chip>
                <h2 className="mt-8 max-w-[700px] text-[104px] font-extrabold leading-[1.02] tracking-[-0.035em]">
                    <Words text={PLAY_HEADLINE} t={t} at={0.4} gap={0.1} />
                </h2>
                <p className="mt-8 text-[40px] font-semibold leading-snug text-on-surface-variant" style={rise(t, 1.0)}>
                    An IDE to explore, apps that run on a virtual phone, and {ACHIEVEMENT_TOTAL} hidden easter eggs to find.
                </p>
                <div className="mt-10 flex max-w-[840px] flex-wrap gap-4">
                    {PLAY_FEATURES.map((f, i) => (
                        <Chip key={f.label} icon={f.icon} className={i === PLAY_FEATURES.length - 1 ? "bg-primary text-on-primary" : "border-[3px] border-outline-variant"} style={rise(t, 1.3 + i * 0.12, 0.6, 30)}>
                            {f.label}
                        </Chip>
                    ))}
                </div>
            </div>

            {/* Right: the trophy panel filling up */}
            <div className="absolute left-[1080px] top-[150px] w-[700px] rounded-[56px] bg-surface-container-high p-10 shadow-2xl" style={pop(t, 0.5, 1.1)}>
                <div className="flex items-center gap-6">
                    <div className="relative grid h-[104px] w-[104px] place-items-center text-on-primary">
                        <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary" style={{ transform: `rotate(${t * 20}deg)` }} />
                        <MdEmojiEvents size={54} className="relative" />
                    </div>
                    <div>
                        <p className="text-[64px] font-extrabold leading-none tabular-nums">
                            {found}
                            <span className="text-[38px] text-on-surface-variant">/{ACHIEVEMENT_TOTAL}</span>
                        </p>
                        <p className="mt-2 text-[28px] font-semibold text-on-surface-variant">easter eggs found</p>
                    </div>
                </div>
                <div className="mt-7 flex h-[14px] gap-[4px]">
                    {Array.from({ length: ACHIEVEMENT_TOTAL }, (_, i) => (
                        <span key={i} className={`h-full flex-1 first:rounded-l-full last:rounded-r-full ${i < found ? "bg-primary" : "bg-surface-container-highest"}`} />
                    ))}
                </div>
                <div className="mt-8 flex flex-col gap-4">
                    {PLAY_CARDS.map((id, i) => {
                        const a = ACHIEVEMENT_BY_ID[id];
                        const at = PLAY_CARD_AT[i];
                        const k = spring(prog(t, at, 0.9));
                        const tone = TONE_CLASS[toneAt(i)];
                        const seal = spring(prog(t, at + 0.25, 0.7));
                        const Icon = a.icon;
                        return (
                            <div
                                key={id}
                                className="flex items-center gap-6 rounded-[36px] bg-surface p-5"
                                style={{ opacity: clamp01(prog(t, at, 0.15)), transform: `translateX(${(1 - k) * 160}px) scale(${mix(0.85, 1, k)})` }}
                            >
                                <div className={`relative grid h-[92px] w-[92px] shrink-0 place-items-center ${tone.text}`}>
                                    <Shape name={a.shape} className={`absolute inset-0 h-full w-full ${tone.fill}`} style={{ transform: `rotate(${(1 - k) * -90}deg)` }} />
                                    <Icon size={46} className="relative" />
                                    <div className="absolute -bottom-2 -right-2 grid h-[42px] w-[42px] place-items-center text-on-primary" style={{ transform: `scale(${seal}) rotate(${(1 - seal) * -120}deg)` }}>
                                        <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary" />
                                        <MdCheck size={28} className="relative" />
                                    </div>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[22px] font-bold uppercase tracking-[0.12em] text-primary">Achievement unlocked</p>
                                    <p className="mt-1 truncate text-[38px] font-extrabold leading-tight tracking-[-0.02em]">{a.title}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

/* ---------- 8. Call to action ---------- */

function SceneContact(t: number) {
    return (
        <>
            <DecoOutline name="flower" x={1800} y={110} size={380} turn={t * 10} className="text-on-primary-container/25" />
            <div className="absolute" style={{ left: 520 - 330, top: 540 - 330, width: 660, height: 660 }}>
                <div className="absolute inset-0" style={pop(t, 0.1, 1.2)}>
                    <Shape name="sunny" className="h-full w-full fill-primary" style={{ transform: `rotate(${t * 12}deg)` }} />
                </div>
                <div className="absolute inset-[70px]" style={pop(t, 0.3, 1.1)}>
                    <ShapedImage src={about.photo} size={520} className="bg-surface" />
                </div>
            </div>
            <div className="absolute left-[960px] top-[250px] w-[860px]">
                <p className="text-[48px] font-bold" style={rise(t, 0.4)}>{NAME}</p>
                <h2 className="mt-3 text-[74px] font-extrabold leading-[1.08] tracking-[-0.03em]">
                    <Words text={profile.openTo} t={t} at={0.55} gap={0.06} />
                </h2>
                <div className="mt-12 inline-flex items-center gap-5 rounded-full bg-primary px-10 py-5 text-[72px] font-extrabold tracking-[-0.02em] text-on-primary shadow-xl" style={pop(t, 1.7, 1)}>
                    <MdLanguage size={70} /> {HOMEPAGE}
                </div>
                <div className="mt-10 flex gap-4">
                    <Chip icon={FaGithub} className="bg-on-primary-container/12" style={rise(t, 2.3)}>{SOCIALS.github}</Chip>
                    <Chip icon={FaLinkedin} className="bg-on-primary-container/12" style={rise(t, 2.4)}>{SOCIALS.linkedin}</Chip>
                </div>
            </div>
        </>
    );
}

/* ---------- Timeline ---------- */

const SCENE_DEFS: Omit<SceneDef, "text">[] = [
    { id: "hello", chapter: "Hello", dur: 5.5, bg: "bg-surface text-on-surface", origin: [960, 540], shape: "cookie9", render: SceneHello },
    { id: "mission", chapter: "What I do", dur: 6, bg: "bg-primary text-on-primary", origin: [560, 540], shape: "flower", render: SceneMission },
    { id: "numbers", chapter: "In numbers", dur: 5.5, bg: "bg-surface-container-low text-on-surface", origin: [1520, 540], shape: "sunny", render: SceneNumbers },
    { id: "journey", chapter: "Where I've worked", dur: 6.5, bg: "bg-surface text-on-surface", origin: [960, 980], shape: "cookie4", render: SceneJourney },
    { id: "apps", chapter: "Apps", dur: APPS.length * APP_DUR, bg: "bg-surface-container text-on-surface", origin: [AXIS_X1, AXIS_Y], shape: "squircle", render: SceneApps },
    { id: "stack", chapter: "Stack", dur: 4.5, bg: "bg-surface text-on-surface", origin: [1490, 560], shape: "cookie9", render: SceneStack },
    { id: "play", chapter: "Play with it", dur: 6, bg: "bg-surface-container-low text-on-surface", origin: [1430, 500], shape: "flower", render: ScenePlay },
    { id: "contact", chapter: "Let's talk", dur: 5.5, bg: "bg-primary-container text-on-primary-container", origin: [960, 540], shape: "sunny", noMark: true, render: SceneContact },
];

const SCENE_TEXT: Record<string, string> = {
    hello: `Hi, I'm ${about.alias} (${about.aliasRole}? Oops, just kidding), aka ${NAME}. ${ROLE}${COMPANY ? ` at ${COMPANY}` : ""}, ${about.location}.`,
    mission: `${MISSION} Offline, my apps keep saving, queue changes, keep maps working, then sync when the network is back.`,
    numbers: `Building software since ${SINCE}. ${STATS.map((s) => `${s.to}${s.suffix} ${s.label.toLowerCase()}`).join(", ")}. Teams in ${COUNTRIES.join(", ")}.`,
    journey: `Where I've worked, from ${SINCE} to today: ${JOURNEY.map((j) => j.company).join(", ")}. Now: ${ROLE}.`,
    apps: `Apps: ${APPS.map((a) => `${a.name}, ${a.description.toLowerCase()} (${a.owner.toLowerCase()})`).join("; ")}.`,
    stack: `${STACK_HEADLINE.join(", ")}. ${STACK_TAGLINE}. Also ${STACK_CLOUD.join(", ")}.`,
    play: `${PLAY_HEADLINE}: an IDE to explore, apps that run on a virtual phone, and ${ACHIEVEMENT_TOTAL} hidden easter eggs to find. Achievements unlocked: ${PLAY_CARDS.map((id) => ACHIEVEMENT_BY_ID[id].title).join(", ")}.`,
    contact: `${profile.openTo} ${HOMEPAGE}, GitHub ${SOCIALS.github}, LinkedIn ${SOCIALS.linkedin}.`,
};

export const SCENES = (() => {
    let start = 0;
    return SCENE_DEFS.map((s) => {
        const scene = { ...s, text: SCENE_TEXT[s.id], start };
        start += s.dur;
        return scene;
    });
})();

// Timeline data next to the scenes it measures; editing this file just reloads the reel instead of hot-swapping it
// eslint-disable-next-line react-refresh/only-export-components
export const REEL_DURATION = SCENES.reduce((sum, s) => sum + s.dur, 0);

/** When things happen inside the scenes (local seconds), for the sound design in sound.ts */
// eslint-disable-next-line react-refresh/only-export-components
export const BEATS = {
    nameLetters: [...about.alias].map((_, i) => 0.75 + i * 0.07),
    swapAt: SWAP_AT,
    oopsAt: OOPS_AT,
    strikeAt: STRIKE_AT,
    missionWords: MISSION.split(" ").map((_, i) => 0.5 + i * 0.1),
    offlineRows: OFFLINE_ROWS.map((_, i) => 0.9 + i * 0.85),
    offAt: OFF_AT,
    backAt: BACK_AT,
    /** Count-up tiles: when each pops, and when its number steps up */
    stats: STATS.map((s, i) => {
        const steps: number[] = [];
        const at = 0.9 + i * 0.2;
        for (let n = 1; n <= s.to; n++) {
            // First time the shown number reaches n (bisection on the emphasized curve)
            let lo = 0, hi = 1;
            for (let j = 0; j < 20; j++) {
                const m = (lo + hi) / 2;
                if (Math.round(s.to * ease.emph(m)) < n) lo = m;
                else hi = m;
            }
            steps.push(at + 1.5 * hi);
        }
        return { pop: 0.6 + i * 0.18, steps };
    }),
    countries: COUNTRIES.map((_, i) => 2.55 + i * 0.14),
    drawAt: DRAW_AT,
    drawDur: DRAW_DUR,
    jobs: JOURNEY.map((j) => reachAt(axisX(j.month))),
    appDur: APP_DUR,
    appCount: APPS.length,
    appHasSecondScreen: APPS.map((a) => a.screens.length > 1),
    stackWords: STACK_HEADLINE.map((_, i) => 0.25 + i * 0.35),
    stackChips: STACK_CLOUD.map((_, i) => 0.9 + i * 0.05),
    playWords: PLAY_HEADLINE.split(" ").map((_, i) => 0.4 + i * 0.1),
    playCards: PLAY_CARD_AT,
    reveal: REVEAL,
};
