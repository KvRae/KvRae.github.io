import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { FiCheck, FiCheckCircle, FiTerminal } from "react-icons/fi";
import { VscSourceControl } from "react-icons/vsc";
import type { IdeFile } from "../files.tsx";
import { buildOutput } from "../logcat.ts";
import { shapePath } from "../../utils/shapes.ts";
import { BUILD_LINE_MS, type BuildRequest } from "./BottomPanel.tsx";
import { LoadingIndicator } from "./SplashScreen.tsx";

/** The chomper: a gold M3 Expressive cookie with a mouth that opens and shuts, facing the way it goes */
function Chomper() {
    return (
        <svg viewBox="0 0 200 200" className="block h-full w-full" aria-hidden>
            <path d={shapePath("cookie9")} fill="#F4CE14" />
            {/* The mouth is a wedge in the status bar's colour, opening and closing from the centre */}
            <path className="build-mouth" d="M100 100 L205 40 L205 160 Z" fill="var(--color-primary-container)" />
            <circle cx="112" cy="58" r="14" fill="#1b1b1f" />
        </svg>
    );
}

/** A build output line as a short step name beside the bar: "> Task :app:packageDebug" -> ":app:packageDebug" */
function stepLabel(line: string) {
    if (line.startsWith("> Task ")) return line.slice(7).replace(" UP-TO-DATE", "");
    if (line.startsWith("> Configure")) return "Configuring project";
    if (line.startsWith("BUILD")) return "Build successful";
    if (line.startsWith("Installing")) return "Installing APK";
    if (line.startsWith("Launching") || line.startsWith("$ adb")) return "Launching app";
    return null;
}

// One long wave, wider than any bar, scrolled one wavelength (12px) per cycle
const WAVE_W = 260;
const WAVE = `M0 5 Q3 1.5 6 5 ${Array.from({ length: Math.ceil(WAVE_W / 6) }, (_, i) => `T${12 + i * 6} 5`).join(" ")}`;

/**
 * Build progress as an M3 Expressive pill on the gold container: a shape-morphing loading indicator, a wavy progress
 * bar (wave for the done part, a flat track after a gap, a stop dot at the end) with the chomper riding its head, the
 * percentage and the current step. It lasts as long as the build output takes to stream (lines × BUILD_LINE_MS).
 * The fill, the chomper and the wave are CSS animations on --build-d; only the step and percentage re-render.
 */
function BuildRunner({ build }: { build: BuildRequest }) {
    const lines = useMemo(() => buildOutput(build.run, build.device, build.app, build.debug), [build]);
    const lineMs = build.fast ? 0 : BUILD_LINE_MS;
    const duration = lines.length * lineMs;
    // The step follows the build output as it streams (one line every BUILD_LINE_MS)
    const [line, setLine] = useState(0);
    useEffect(() => {
        const started = performance.now();
        const id = window.setInterval(() => setLine(lineMs ? Math.min(Math.floor((performance.now() - started) / lineMs), lines.length - 1) : lines.length - 1), Math.max(16, lineMs / 2));
        return () => window.clearInterval(id);
    }, [lines, lineMs]);
    const step = lines.slice(0, line + 1).map(stepLabel).filter(Boolean).pop() ?? "Starting build";
    const pct = Math.round(((line + 1) / lines.length) * 100);

    return (
        <span
            key={build.id}
            className="build-pill flex h-[22px] shrink-0 items-center gap-2 rounded-full bg-primary-container pl-1 pr-2.5 text-on-primary-container"
            style={{ "--build-d": `${duration}ms` } as CSSProperties}
            role="progressbar"
            aria-label="Build progress"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-primary/15">
                <span className="scale-[0.8]"><LoadingIndicator color="var(--color-primary)" /></span>
            </span>
            {/* Wavy progress: flat track (after a gap) with a stop dot, the wave revealed over it, the chomper at its head */}
            <span className="relative block h-[14px] w-20 sm:w-36" aria-hidden>
                <span className="build-rest absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-primary/25" />
                <span className="absolute right-0 top-1/2 h-[4px] w-[4px] -translate-y-1/2 rounded-full bg-primary" />
                <span className="build-done absolute inset-y-0 left-0 right-0 overflow-hidden">
                    <span className="build-wave absolute left-0 top-[2px] block">
                        <svg width={WAVE_W + 12} height="10" viewBox={`0 0 ${WAVE_W + 12} 10`} className="block overflow-visible">
                            <path d={WAVE} fill="none" stroke="var(--color-primary)" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                    </span>
                </span>
                <span className="build-run absolute top-0 h-[14px] w-[14px]">
                    <Chomper />
                </span>
            </span>
            <span className="w-8 text-right font-mono text-[11.5px] font-semibold tabular-nums text-primary">{pct}%</span>
            <span className="hidden max-w-44 truncate font-mono text-[11.5px] md:inline" title={step} aria-live="polite">
                {step}
            </span>
        </span>
    );
}

const LANG_LABEL = { kotlin: "Kotlin", xml: "XML", gradle: "Gradle Kotlin DSL", markdown: "Markdown", video: "MP4 video" };

interface StatusBarProps {
    file: IdeFile | null;
    selectedLine: number | null;
    status: "synced" | "building" | "success";
    /** The build in progress, for the progress runner */
    build: BuildRequest | null;
    bottomOpen: boolean;
    onToggleBottom: () => void;
}

export default function StatusBar({ file, selectedLine, status, build, bottomOpen, onToggleBottom }: StatusBarProps) {
    return (
        <footer className="relative flex h-7 shrink-0 items-center gap-3 border-t border-ide-border bg-ide-toolbar px-2 text-[12.5px] text-ide-muted">
            {/* While building, a gold glow sweeps along the top edge so the build is noticed from anywhere */}
            {status === "building" && <span className="build-edge pointer-events-none absolute inset-x-0 -top-px h-[2px] overflow-hidden" aria-hidden><span className="build-edge-glow absolute inset-y-0 w-1/3" /></span>}
            <button onClick={onToggleBottom} data-tour="bottom-toggle" className={`inline-flex items-center gap-1 rounded px-1.5 hover:bg-ide-hover ${bottomOpen ? "text-ide-text" : ""}`}>
                <FiTerminal size={11} /> Logcat
            </button>
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
                {status === "building" ? (
                    <span className="truncate"><span className="hidden sm:inline">Gradle build running…</span><span className="sm:hidden">Building…</span></span>
                ) : status === "success" ? (
                    <span className="build-ok inline-flex items-center gap-1.5 font-semibold text-ide-run">
                        <span className="build-ok-badge relative grid h-[17px] w-[17px] place-items-center">
                            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden><path d={shapePath("cookie9")} fill="currentColor" /></svg>
                            <FiCheck size={10} strokeWidth={4} className="relative text-ide-toolbar" />
                        </span>
                        Build successful
                    </span>
                ) : (
                    <><FiCheckCircle size={11} /> Gradle sync finished</>
                )}
            </span>
            <div className="flex-1" />
            {/* Build progress on the right, as in the IDE's own status bar */}
            {status === "building" && build && <BuildRunner build={build} />}
            {file && (
                <>
                    <span className="hidden sm:inline">{file.lang === "video" ? "1920×1080" : selectedLine ? `${selectedLine}:1` : `${file.code.length} lines`}</span>
                    <span className="hidden sm:inline">{LANG_LABEL[file.lang]}</span>
                </>
            )}
            <span className="hidden md:inline">UTF-8</span>
            <span className="inline-flex items-center gap-1"><VscSourceControl size={11} /> android-site</span>
        </footer>
    );
}
