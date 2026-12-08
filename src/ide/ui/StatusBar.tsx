import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { FiCheckCircle, FiTerminal } from "react-icons/fi";
import { VscSourceControl } from "react-icons/vsc";
import type { IdeFile } from "../files.tsx";
import { buildOutput } from "../logcat.ts";
import { shapePath } from "../../utils/shapes.ts";
import { BUILD_LINE_MS, type BuildRequest } from "./BottomPanel.tsx";

/** The chomper: a gold M3 Expressive cookie with a mouth that opens and shuts, facing the way it goes */
function Chomper() {
    return (
        <svg viewBox="0 0 200 200" className="block h-full w-full" aria-hidden>
            <path d={shapePath("cookie9")} fill="#F4CE14" />
            {/* The mouth is a wedge in the status bar's colour, opening and closing from the centre */}
            <path className="build-mouth" d="M100 100 L205 40 L205 160 Z" fill="var(--color-ide-toolbar)" />
            <circle cx="112" cy="58" r="14" fill="#1b1b1f" />
        </svg>
    );
}

/** Where the dots sit along the bar (0–1): the chomper eats each one as it reaches it */
const COINS = [0.16, 0.32, 0.48, 0.64, 0.8];

/**
 * Build progress as a little arcade scene: a chomper runs along a chunky bar eating the dots ahead of it, the fill
 * following behind. It lasts as long as the build output takes to stream (lines × BUILD_LINE_MS), and keeps chomping
 * at the end until the build reports done.
 */
/** A build output line as a short step name under the bar: "> Task :app:packageDebug" -> ":app:packageDebug" */
function stepLabel(line: string) {
    if (line.startsWith("> Task ")) return line.slice(7).replace(" UP-TO-DATE", "");
    if (line.startsWith("> Configure")) return "Configuring project";
    if (line.startsWith("BUILD")) return "Build successful";
    if (line.startsWith("Installing")) return "Installing APK";
    if (line.startsWith("Launching") || line.startsWith("$ adb")) return "Launching app";
    return null;
}

function BuildRunner({ build }: { build: BuildRequest }) {
    const lines = useMemo(() => buildOutput(build.run, build.device, build.app, build.debug), [build]);
    const duration = lines.length * BUILD_LINE_MS;
    // The step under the bar follows the build output as it streams (one line every BUILD_LINE_MS)
    const [line, setLine] = useState(0);
    useEffect(() => {
        const started = performance.now();
        const id = window.setInterval(() => setLine(Math.min(Math.floor((performance.now() - started) / BUILD_LINE_MS), lines.length - 1)), BUILD_LINE_MS / 2);
        return () => window.clearInterval(id);
    }, [lines]);
    const step = lines.slice(0, line + 1).map(stepLabel).filter(Boolean).pop() ?? "Starting build";

    return (
        <span key={build.id} className="flex w-24 shrink-0 flex-col sm:w-44" style={{ "--build-d": `${duration}ms` } as CSSProperties}>
            <span className="build-runner relative block h-3.5" aria-hidden>
                <span className="build-track absolute inset-x-0 bottom-[5px] h-[2px]">
                    <span className="build-fill absolute inset-y-0 left-0" />
                </span>
                {COINS.map((at) => (
                    <span key={at} className="build-coin absolute bottom-[4px] h-[4px] w-[4px] rounded-full" style={{ left: `${at * 100}%`, "--at": at } as CSSProperties} />
                ))}
                <span className="build-run absolute bottom-0 left-0 h-[14px] w-[14px]">
                    <Chomper />
                </span>
            </span>
            {/* The current step, under the bar */}
            <span className="truncate font-mono text-[11.5px] leading-3 text-ide-muted" title={step} aria-live="polite">
                {step}
            </span>
        </span>
    );
}

const LANG_LABEL = { kotlin: "Kotlin", xml: "XML", gradle: "Gradle Kotlin DSL", markdown: "Markdown" };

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
        <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-ide-border bg-ide-toolbar px-2 text-[12.5px] text-ide-muted">
            <button onClick={onToggleBottom} data-tour="bottom-toggle" className={`inline-flex items-center gap-1 rounded px-1.5 hover:bg-ide-hover ${bottomOpen ? "text-ide-text" : ""}`}>
                <FiTerminal size={11} /> Logcat
            </button>
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
                {status === "building" ? (
                    <span className="truncate"><span className="hidden sm:inline">Gradle build running…</span><span className="sm:hidden">Building…</span></span>
                ) : status === "success" ? (
                    <><FiCheckCircle size={11} className="text-ide-run" /> Build successful</>
                ) : (
                    <><FiCheckCircle size={11} /> Gradle sync finished</>
                )}
            </span>
            <div className="flex-1" />
            {/* Build progress on the right, as in the IDE's own status bar */}
            {status === "building" && build && <BuildRunner build={build} />}
            {file && (
                <>
                    <span className="hidden sm:inline">{selectedLine ? `${selectedLine}:1` : `${file.code.length} lines`}</span>
                    <span className="hidden sm:inline">{LANG_LABEL[file.lang]}</span>
                </>
            )}
            <span className="hidden md:inline">UTF-8</span>
            <span className="inline-flex items-center gap-1"><VscSourceControl size={11} /> android-site</span>
        </footer>
    );
}
