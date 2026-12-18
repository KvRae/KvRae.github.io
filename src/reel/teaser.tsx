import type { ReactNode } from "react";
import { MdEmojiEvents, MdLanguage, MdPlayArrow, MdQuestionMark } from "react-icons/md";
import { K_PATH } from "../components/logoPath.ts";
import { Shape, ShapeDefs } from "../ide/phone/shapes.tsx";
import { TONE_CLASS, toneAt } from "../ide/phone/tones.ts";
import { ACHIEVEMENTS, ACHIEVEMENT_TOTAL } from "../utils/achievements.ts";
import { about, asset } from "../utils/content.ts";
import { type ShapeName, SHAPE_NAMES } from "../utils/shapes.ts";
import { clamp01, ease, mix, pop, prog, rise, shapeClip, spring } from "./motion.ts";
import { Chip, Deco, DecoOutline, ShapedImage, Words } from "./scenes.tsx";
import { APPS, HOMEPAGE } from "./script.ts";

/*
 * The LinkedIn teaser: a short, square, looping motion graphic that hints at what the site hides (the IDE, the apps
 * that run, the easter eggs) without showing it, so people go and explore. Built like the intro reel: every frame is
 * a pure function of the time. scripts/build-teaser.mjs renders it (index.html?teaser-export) to a GIF.
 */

export const TEASER_SIZE = 1080;
const REVEAL = 0.6;

interface TeaserScene {
    id: string;
    dur: number;
    bg: string;
    origin: [number, number];
    shape: ShapeName;
    noMark?: boolean;
    render: (t: number) => ReactNode;
}

/* ---------- 1. Hook: this isn't a résumé ---------- */

const STRIKE_AT = 1.15;

function SceneHook(t: number) {
    const strike = ease.emph(prog(t, STRIKE_AT, 0.35));
    return (
        <>
            <DecoOutline name="cookie9" x={950} y={150} size={320} turn={t * 14} className="text-outline-variant/70" />
            <Deco name="flower" x={110} y={990} size={300} turn={-t * 12} className="fill-primary-container" style={pop(t, 0.1, 1)} />
            <div className="absolute left-[110px] top-[300px] w-[860px]">
                <div className="flex items-center gap-5" style={rise(t, 0.05)}>
                    <ShapedImage src={about.avatar} size={96} shape="cookie9" className="bg-surface-container-high [image-rendering:pixelated]" />
                    <span className="text-[38px] font-bold text-on-surface-variant">{about.alias}'s portfolio</span>
                </div>
                <h1 className="mt-10 text-[120px] font-extrabold leading-[1.02] tracking-[-0.04em]">
                    <Words text="This isn't a" t={t} at={0.2} gap={0.09} />
                    <span className="relative inline-block" style={rise(t, 0.47, 0.75, 70)}>
                        résumé.
                        <span className="absolute left-[-4%] top-[54%] h-[14px] origin-left rounded-full bg-primary" style={{ width: "108%", transform: `scaleX(${strike}) rotate(-4deg)` }} />
                    </span>
                </h1>
                <div className="mt-12 inline-block" style={{ ...pop(t, STRIKE_AT + 0.3, 0.9), transformOrigin: "left center" }}>
                    <span className="inline-block rotate-[-3deg] rounded-[28px] bg-primary px-9 py-4 text-[64px] font-extrabold tracking-[-0.02em] text-on-primary shadow-xl">
                        It's a playground.
                    </span>
                </div>
            </div>
        </>
    );
}

/* ---------- 2. An IDE to explore ---------- */

const CODE: [string, string][][] = [
    [["kw", "val "], ["fn", "me"], ["", " = "], ["type", "Developer"], ["", "("]],
    [["prop", "    name"], ["", " = "], ["str", `"${about.alias}"`], ["", ","]],
    [["prop", "    loves"], ["", " = "], ["fn", "listOf"], ["", "("], ["str", '"Kotlin"'], ["", "),"]],
    [["prop", "    secrets"], ["", " = "], ["num", "40"], ["", ","]],
    [["", ")"]],
    [["cmt", "// go on, open the files"]],
];
const SYN: Record<string, string> = { kw: "text-syn-kw", fn: "text-syn-fn", type: "text-syn-type", prop: "text-syn-prop", str: "text-syn-str", num: "text-syn-num", cmt: "text-syn-cmt italic", "": "text-ide-text" };
const CODE_CHARS = CODE.reduce((n, line) => n + line.reduce((m, [, s]) => m + s.length, 0), 0);
const TREE = ["About.kt", "Experience.kt", "Skills.kt", "Contact.kt", "???.kt"];

function Code({ shown }: { shown: number }) {
    let left = shown;
    return (
        <>
            {CODE.map((line, li) => {
                if (left <= 0) return <div key={li} className="h-[44px]" />;
                const spans = line.map(([k, s], i) => {
                    const part = s.slice(0, Math.max(0, left));
                    left -= s.length;
                    return <span key={i} className={SYN[k]}>{part}</span>;
                });
                const typing = left < 0;
                return (
                    <div key={li} className="h-[44px] whitespace-pre">
                        {spans}
                        {typing && <span className="ml-[2px] inline-block h-[34px] w-[4px] translate-y-[6px] bg-primary" />}
                    </div>
                );
            })}
        </>
    );
}

function SceneIde(t: number) {
    const shown = Math.floor(CODE_CHARS * ease.std(prog(t, 0.75, 1.5)));
    const win = spring(prog(t, 0.35, 1));
    return (
        <>
            <DecoOutline name="flower" x={980} y={110} size={300} turn={t * 12} className="text-on-primary/25" />
            <div className="absolute left-[90px] top-[90px]">
                <h2 className="text-[96px] font-extrabold leading-[1] tracking-[-0.04em]"><Words text="Open the IDE." t={t} at={0.15} gap={0.1} /></h2>
                <p className="mt-4 text-[40px] font-semibold opacity-80" style={rise(t, 0.4)}>Every file is a part of my story.</p>
            </div>
            <div
                className="absolute left-[90px] top-[400px] flex h-[560px] w-[900px] overflow-hidden rounded-[40px] bg-ide-bg shadow-2xl"
                style={{ opacity: clamp01(win * 2), transform: `translateY(${(1 - win) * 120}px) rotate(${(1 - win) * 4}deg)` }}
            >
                <div className="w-[280px] shrink-0 border-r-2 border-ide-border bg-ide-panel px-5 py-7 font-mono text-[22px] text-ide-text">
                    <div className="mb-5 flex gap-3">
                        {["bg-[#ff5f57]", "bg-[#febc2e]", "bg-[#28c840]"].map((c) => <span key={c} className={`h-[18px] w-[18px] rounded-full ${c}`} />)}
                    </div>
                    {TREE.map((f, i) => (
                        <div key={f} className={`truncate rounded-[12px] px-3 py-[7px] ${i === 0 ? "bg-primary/20 text-primary" : ""}`} style={rise(t, 0.55 + i * 0.07, 0.5, 20)}>
                            {f}
                        </div>
                    ))}
                </div>
                <div className="relative flex-1 px-8 py-9 font-mono text-[26px] leading-[44px]">
                    <Code shown={shown} />
                </div>
            </div>
        </>
    );
}

/* ---------- 3. Apps that run ---------- */

const PRESS_AT = 1.75;

function SceneApps(t: number) {
    const press = prog(t, PRESS_AT, 0.25);
    const squish = press > 0 && press < 1 ? 1 - Math.sin(press * Math.PI) * 0.12 : 1;
    const launch = ease.emph(prog(t, PRESS_AT + 0.2, 0.6));
    return (
        <>
            <Deco name="sunny" x={980} y={980} size={360} turn={t * 10} className="fill-tertiary-container" style={pop(t, 0.1, 1)} />
            <div className="absolute left-[90px] top-[110px] w-[460px]">
                <h2 className="text-[100px] font-extrabold leading-[1] tracking-[-0.04em]"><Words text="Run my apps." t={t} at={0.15} gap={0.1} /></h2>
                <p className="mt-8 text-[40px] font-semibold leading-snug text-on-surface-variant" style={rise(t, 0.45)}>
                    Right there, on a phone in your browser.
                </p>
                <div className="mt-12 inline-flex items-center gap-3 rounded-full bg-primary px-9 py-5 text-[48px] font-extrabold text-on-primary shadow-xl" style={{ ...pop(t, 0.9, 0.9), scale: String(squish) }}>
                    <MdPlayArrow size={58} /> Run
                </div>
            </div>
            {/* The phone */}
            <div className="absolute left-[600px] top-[110px] h-[860px] w-[400px] rounded-[60px] border-[12px] border-on-surface bg-surface p-[22px]" style={rise(t, 0.25, 0.8, 120)}>
                <div className="mx-auto mb-7 h-[18px] w-[18px] rounded-full bg-on-surface" />
                <div className="grid grid-cols-2 gap-x-6 gap-y-8" style={{ opacity: 1 - launch }}>
                    {APPS.map((a, i) => (
                        <div key={a.name} className="flex flex-col items-center gap-2" style={pop(t, 0.6 + i * 0.12, 0.8)}>
                            {a.icon ? (
                                <img src={asset(a.icon)} alt="" className="h-[120px] w-[120px] rounded-[34px] object-cover" />
                            ) : (
                                <div className={`h-[120px] w-[120px] rounded-[34px] ${TONE_CLASS[toneAt(i)].fill}`} />
                            )}
                            <span className="max-w-[150px] truncate text-[22px] font-semibold">{a.name}</span>
                        </div>
                    ))}
                </div>
                {/* The first app opening from its icon */}
                {launch > 0 && APPS[0]?.screens[0] && (
                    <img
                        src={asset(APPS[0].screens[0])}
                        alt=""
                        className="absolute inset-[10px] h-[calc(100%-20px)] w-[calc(100%-20px)] rounded-[46px] object-cover object-top"
                        style={{ clipPath: shapeClip("squircle", 95, 200, mix(60, 820, launch), 0), opacity: clamp01(launch * 3) }}
                    />
                )}
            </div>
        </>
    );
}

/* ---------- 4. Easter eggs ---------- */

const FOUND = [6, 19, 31];
const FOUND_AT = [1.0, 1.35, 1.7];

function SceneEggs(t: number) {
    const found = FOUND_AT.filter((at) => t >= at + 0.2).length;
    return (
        <>
            <DecoOutline name="sunny" x={120} y={130} size={260} turn={-t * 12} className="text-outline-variant/60" />
            <div className="absolute inset-x-[90px] top-[100px]">
                <h2 className="text-[96px] font-extrabold leading-[1] tracking-[-0.04em]">
                    <Words text={`${ACHIEVEMENT_TOTAL} easter eggs.`} t={t} at={0.15} gap={0.1} />
                </h2>
                <p className="mt-5 text-[42px] font-semibold text-on-surface-variant" style={rise(t, 0.4)}>Hidden everywhere. No map.</p>
            </div>
            <div className="absolute left-[90px] top-[340px] grid w-[900px] grid-cols-8 gap-[16px]">
                {ACHIEVEMENTS.slice(0, 40).map((a, i) => {
                    const fi = FOUND.indexOf(i);
                    const k = fi >= 0 ? spring(prog(t, FOUND_AT[fi], 0.8)) : 0;
                    const shape = SHAPE_NAMES[i % SHAPE_NAMES.length];
                    const tone = TONE_CLASS[toneAt(fi)];
                    const Icon = a.icon;
                    return (
                        <div key={a.id} className="relative h-[94px] w-[94px]" style={pop(t, 0.3 + (i % 8) * 0.03 + Math.floor(i / 8) * 0.05, 0.7)}>
                            {k < 0.5 ? (
                                <div className="absolute inset-0 grid place-items-center text-outline" style={{ transform: `scaleX(${1 - k * 2})` }}>
                                    <DecoOutline name={shape} x={47} y={47} size={94} className="text-outline-variant" style={{ strokeDasharray: "8 7" }} />
                                    <MdQuestionMark size={40} className="relative" />
                                </div>
                            ) : (
                                <div className={`absolute inset-0 grid place-items-center ${tone.text}`} style={{ transform: `scaleX(${(k - 0.5) * 2})` }}>
                                    <Shape name={a.shape} className={`absolute inset-0 h-full w-full ${tone.fill}`} />
                                    <Icon size={46} className="relative" />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="absolute bottom-[56px] left-[90px] flex items-center gap-5" style={rise(t, 0.8)}>
                <div className="relative grid h-[90px] w-[90px] place-items-center text-on-primary">
                    <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary" style={{ transform: `rotate(${t * 30}deg)` }} />
                    <MdEmojiEvents size={48} className="relative" />
                </div>
                <p className="text-[56px] font-extrabold tabular-nums">
                    {found}<span className="text-[36px] text-on-surface-variant">/{ACHIEVEMENT_TOTAL} found</span>
                </p>
            </div>
        </>
    );
}

/* ---------- 5. Go explore ---------- */

function SceneCta(t: number) {
    return (
        <>
            <Deco name="sunny" x={540} y={350} size={400} turn={t * 16} className="fill-primary" style={pop(t, 0.05, 1)} />
            <div className="absolute left-[540px] top-[350px] grid h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 place-items-center text-on-primary" style={pop(t, 0.25, 0.9)}>
                <svg viewBox="0 0 127 131" className="h-[190px] w-[190px]" fill="none" aria-hidden>
                    <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" stroke="currentColor" strokeWidth="9" />
                    <path d={K_PATH} fill="currentColor" />
                </svg>
            </div>
            <div className="absolute inset-x-0 top-[48px] flex justify-center" style={rise(t, 0.2)}>
                <span className="inline-flex items-center gap-4 rounded-full bg-on-primary-container/12 px-8 py-3 text-[34px] font-bold">
                    <span className="h-[18px] w-[18px] rounded-full bg-[#3ddc84]" style={{ opacity: 0.55 + 0.45 * Math.cos(t * 6) }} /> We're live again
                </span>
            </div>
            <div className="absolute inset-x-0 top-[590px] text-center">
                <h2 className="text-[112px] font-extrabold leading-[1] tracking-[-0.04em]"><Words text="Go explore." t={t} at={0.45} gap={0.12} /></h2>
                <div className="mt-10 inline-flex items-center gap-4 rounded-full bg-primary px-10 py-5 text-[64px] font-extrabold tracking-[-0.02em] text-on-primary shadow-xl" style={pop(t, 0.9, 0.9)}>
                    <MdLanguage size={62} /> {HOMEPAGE}
                </div>
                <div className="mt-9" style={rise(t, 1.3)}>
                    <Chip className="bg-on-primary-container/12">Found an egg? Tell me in the comments ↓</Chip>
                </div>
            </div>
        </>
    );
}

/* ---------- Timeline ---------- */

const DEFS: TeaserScene[] = [
    { id: "hook", dur: 2.7, bg: "bg-surface text-on-surface", origin: [540, 540], shape: "cookie9", render: SceneHook },
    { id: "ide", dur: 2.7, bg: "bg-primary text-on-primary", origin: [520, 780], shape: "flower", render: SceneIde },
    { id: "apps", dur: 2.7, bg: "bg-surface-container text-on-surface", origin: [800, 540], shape: "squircle", render: SceneApps },
    { id: "eggs", dur: 2.6, bg: "bg-surface-container-low text-on-surface", origin: [300, 900], shape: "cookie4", render: SceneEggs },
    { id: "cta", dur: 3.3, bg: "bg-primary-container text-on-primary-container", origin: [540, 540], shape: "sunny", noMark: true, render: SceneCta },
];

const SCENES = (() => {
    let start = 0;
    return DEFS.map((s) => {
        const scene = { ...s, start };
        start += s.dur;
        return scene;
    });
})();

// eslint-disable-next-line react-refresh/only-export-components
export const TEASER_DURATION = SCENES.reduce((sum, s) => sum + s.dur, 0);

const cover = (x: number, y: number) =>
    Math.max(Math.hypot(x, y), Math.hypot(TEASER_SIZE - x, y), Math.hypot(x, TEASER_SIZE - y), Math.hypot(TEASER_SIZE - x, TEASER_SIZE - y)) / 0.86;

/** One frame of the teaser at time t (seconds) */
export function TeaserStage({ t }: { t: number }) {
    return (
        <div className="m3-dark relative overflow-hidden bg-surface font-sans text-on-surface select-none" style={{ width: TEASER_SIZE, height: TEASER_SIZE }} aria-hidden>
            <ShapeDefs />
            {SCENES.map((s, i) => {
                const next = SCENES[i + 1];
                if (t < s.start || (next && t >= next.start + REVEAL)) return null;
                const lt = t - s.start;
                const k = i === 0 ? 1 : ease.emph(prog(lt, 0, REVEAL));
                const [x, y] = s.origin;
                const clip = k < 1 ? shapeClip(s.shape, x, y, cover(x, y) * k, mix(-70, 0, k)) : undefined;
                return (
                    <div key={s.id} className={`absolute inset-0 overflow-hidden ${s.bg}`} style={{ clipPath: clip, zIndex: i }}>
                        {s.render(lt)}
                        {!s.noMark && (
                            <div className="absolute right-[40px] top-[36px] text-[28px] font-bold opacity-60">{HOMEPAGE}</div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
