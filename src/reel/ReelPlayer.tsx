import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MdClose, MdDownload, MdFullscreen, MdFullscreenExit, MdPause, MdPlayArrow, MdReplay, MdVolumeOff, MdVolumeUp } from "react-icons/md";
import { clock } from "./motion.ts";
import { preloadReel, REEL_MP4 } from "./preload.ts";
import { REEL_DURATION, REEL_H, REEL_W, SCENES } from "./scenes.tsx";
import { ReelStage } from "./ReelStage.tsx";
import { scheduleReel } from "./sound.ts";

/*
 * Plays the intro reel on the site: the stage scaled to fit, its synthesized sound, chapters on the seek bar, keyboard
 * control (Space/K, ←/→, M, F) and fullscreen. Sound is on unless the visitor muted it once (remembered).
 */

const MUTE_KEY = "kvrae-reel-muted";
/** The still shown before playing: the hello scene once everything is in */
const POSTER_T = 4.6;
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface ReelPlayerProps {
    autoPlay?: boolean;
    onClose?: () => void;
    className?: string;
}

export default function ReelPlayer({ autoPlay = false, onClose, className = "" }: ReelPlayerProps) {
    const [t, setT] = useState(POSTER_T);
    const [started, setStarted] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [muted, setMuted] = useState(() => localStorage.getItem(MUTE_KEY) === "1");
    const [soundBlocked, setSoundBlocked] = useState(false);
    const [idle, setIdle] = useState(false);
    const [full, setFull] = useState(false);
    const [scale, setScale] = useState(0);

    const box = useRef<HTMLDivElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const clockRef = useRef({ t0: 0, p0: 0, frame: 0 });
    const tRef = useRef(t);
    tRef.current = t;
    const audio = useRef<{ ctx: AudioContext | null; stop: (() => void) | null }>({ ctx: null, stop: null });
    const idleTimer = useRef(0);

    // Fit the 1920×1080 stage to the box (letterboxed in fullscreen)
    useLayoutEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setScale(Math.min(el.clientWidth / REEL_W, el.clientHeight / REEL_H)));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const stopSound = () => {
        audio.current.stop?.();
        audio.current.stop = null;
    };
    const startSound = useCallback((from: number, mute: boolean) => {
        stopSound();
        if (mute) return;
        const a = audio.current;
        a.ctx ??= new AudioContext();
        const ctx = a.ctx;
        const go = () => (a.stop = scheduleReel(ctx, ctx.destination, from, ctx.currentTime + 0.03));
        if (ctx.state === "running") {
            setSoundBlocked(false);
            go();
        } else {
            // Autoplay without a click: the browser keeps sound off until the visitor interacts
            ctx.resume().then(() => {
                setSoundBlocked(false);
                go();
            });
            setTimeout(() => ctx.state !== "running" && setSoundBlocked(true), 300);
        }
    }, []);

    const pause = useCallback(() => {
        cancelAnimationFrame(clockRef.current.frame);
        stopSound();
        setPlaying(false);
    }, []);

    const play = useCallback(
        (from?: number) => {
            let start = from ?? tRef.current;
            if (!started || start >= REEL_DURATION - 0.05) start = from ?? 0;
            setStarted(true);
            setPlaying(true);
            setT(start);
            const c = clockRef.current;
            cancelAnimationFrame(c.frame);
            c.t0 = start;
            c.p0 = performance.now();
            const tick = (now: number) => {
                const next = c.t0 + (now - c.p0) / 1000;
                if (next >= REEL_DURATION) {
                    setT(REEL_DURATION);
                    pause();
                    return;
                }
                setT(next);
                c.frame = requestAnimationFrame(tick);
            };
            c.frame = requestAnimationFrame(tick);
            startSound(start, muted);
        },
        [muted, pause, startSound, started]
    );

    const seek = (to: number) => {
        const time = Math.max(0, Math.min(REEL_DURATION, to));
        setStarted(true);
        if (playing) play(time);
        else setT(time);
    };

    const toggle = () => (playing ? pause() : play());

    const toggleMute = () => {
        const next = !muted;
        setMuted(next);
        localStorage.setItem(MUTE_KEY, next ? "1" : "0");
        if (playing) startSound(tRef.current, next);
    };

    const toggleFull = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else root.current?.requestFullscreen?.();
    };
    useEffect(() => {
        const onChange = () => setFull(document.fullscreenElement === root.current);
        document.addEventListener("fullscreenchange", onChange);
        return () => document.removeEventListener("fullscreenchange", onChange);
    }, []);

    // Start once the pictures and fonts are in (not with reduced motion: it waits for Play)
    useEffect(() => {
        let alive = true;
        preloadReel().then(() => alive && autoPlay && !prefersReducedMotion() && play(0));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Pause in a background tab; stop everything when closed
    useEffect(() => {
        const onHide = () => document.hidden && pause();
        document.addEventListener("visibilitychange", onHide);
        const a = audio.current;
        const c = clockRef.current;
        return () => {
            document.removeEventListener("visibilitychange", onHide);
            cancelAnimationFrame(c.frame);
            a.stop?.();
            a.ctx?.close();
        };
    }, [pause]);

    // Controls fade out while it plays and the pointer rests
    const wake = () => {
        setIdle(false);
        window.clearTimeout(idleTimer.current);
        idleTimer.current = window.setTimeout(() => setIdle(true), 2500);
    };
    useEffect(() => () => window.clearTimeout(idleTimer.current), []);
    const hideControls = playing && idle;

    const onKey = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (k === " " || k === "k") toggle();
        else if (k === "arrowright") seek(tRef.current + 5);
        else if (k === "arrowleft") seek(tRef.current - 5);
        else if (k === "m") toggleMute();
        else if (k === "f") toggleFull();
        else if (k === "home") seek(0);
        else if (k === "escape" && onClose && !document.fullscreenElement) onClose();
        else return;
        e.preventDefault();
        wake();
    };

    // Seek bar: drag anywhere on it
    const bar = useRef<HTMLDivElement>(null);
    const seekFromPointer = (e: PointerEvent) => {
        const r = bar.current!.getBoundingClientRect();
        seek(((e.clientX - r.left) / r.width) * REEL_DURATION);
    };

    const chapter = [...SCENES].reverse().find((s) => t >= s.start) ?? SCENES[0];
    const ended = started && t >= REEL_DURATION - 0.05;

    return (
        <div
            ref={root}
            role="region"
            aria-label="Intro video about Karam"
            tabIndex={0}
            onKeyDown={onKey}
            onPointerMove={wake}
            onPointerDown={wake}
            className={`m3-dark group/reel relative overflow-hidden bg-black text-on-surface outline-none focus-visible:ring-4 focus-visible:ring-primary/60 ${hideControls ? "cursor-none" : ""} ${full ? "h-full w-full" : "aspect-video w-full rounded-[28px]"} ${className}`}
        >
            {/* The stage */}
            <div ref={box} className="absolute inset-0 grid place-items-center" onClick={() => (started ? toggle() : play(0))}>
                {scale > 0 && (
                    <div style={{ width: REEL_W * scale, height: REEL_H * scale }} className="relative overflow-hidden">
                        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
                            <ReelStage t={t} />
                        </div>
                    </div>
                )}
            </div>

            {/* What the scene says, for screen readers */}
            <p className="sr-only" aria-live="polite">{started ? `${chapter.chapter}. ${chapter.text}` : ""}</p>

            {/* Big play / replay */}
            {(!playing || ended) && (
                <button
                    type="button"
                    onClick={() => play(ended ? 0 : undefined)}
                    aria-label={ended ? "Watch again" : started ? "Play" : "Play intro"}
                    className="m3-state absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28px] bg-primary text-on-primary shadow-xl transition-transform hover:scale-105 sm:h-24 sm:w-24"
                >
                    {ended ? <MdReplay size={44} /> : <MdPlayArrow size={52} />}
                </button>
            )}

            {soundBlocked && !muted && playing && (
                <button
                    type="button"
                    onClick={() => startSound(tRef.current, false)}
                    className="m3-state absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-surface-container-high/90 px-4 py-2 text-sm font-semibold shadow-lg"
                >
                    <MdVolumeUp size={18} /> Tap for sound
                </button>
            )}

            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close intro"
                    className={`m3-state absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-surface-container-high/80 shadow-lg transition-opacity duration-300 ${hideControls ? "opacity-0" : ""}`}
                >
                    <MdClose size={22} />
                </button>
            )}

            {/* Controls */}
            <div
                className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-2 pt-10 transition-opacity duration-300 sm:px-5 sm:pb-3 ${hideControls ? "pointer-events-none opacity-0" : ""}`}
            >
                {/* Seek bar with one segment per chapter */}
                <div
                    ref={bar}
                    role="slider"
                    tabIndex={-1}
                    aria-label="Seek"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(REEL_DURATION)}
                    aria-valuenow={Math.round(t)}
                    aria-valuetext={`${clock(t)}, ${chapter.chapter}`}
                    className="group/bar flex h-5 cursor-pointer touch-none items-center gap-[3px]"
                    onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        seekFromPointer(e);
                    }}
                    onPointerMove={(e) => e.buttons && seekFromPointer(e)}
                >
                    {SCENES.map((s) => {
                        const fill = Math.max(0, Math.min(1, (t - s.start) / s.dur));
                        return (
                            <span key={s.id} title={s.chapter} className="relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/bar:h-2.5" style={{ flex: s.dur }}>
                                <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${fill * 100}%` }} />
                            </span>
                        );
                    })}
                </div>
                <div className="mt-1 flex items-center gap-1 text-white sm:gap-2">
                    <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="m3-state grid h-10 w-10 place-items-center rounded-full">
                        {playing ? <MdPause size={26} /> : <MdPlayArrow size={26} />}
                    </button>
                    <button type="button" onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Mute"} aria-pressed={muted} className="m3-state grid h-10 w-10 place-items-center rounded-full">
                        {muted ? <MdVolumeOff size={22} /> : <MdVolumeUp size={22} />}
                    </button>
                    <span className="font-mono text-[12.5px] tabular-nums opacity-90">
                        {clock(started ? t : 0)} / {clock(REEL_DURATION)}
                    </span>
                    <span className="ml-2 truncate text-sm font-semibold max-sm:hidden">{chapter.chapter}</span>
                    <span className="flex-1" />
                    {__REEL_MP4__ && (
                        <a href={REEL_MP4} download="KvRae-intro.mp4" aria-label="Download the video (MP4)" title="Download MP4" className="m3-state grid h-10 w-10 place-items-center rounded-full">
                            <MdDownload size={22} />
                        </a>
                    )}
                    <button type="button" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"} className="m3-state grid h-10 w-10 place-items-center rounded-full">
                        {full ? <MdFullscreenExit size={24} /> : <MdFullscreen size={24} />}
                    </button>
                </div>
            </div>
        </div>
    );
}
