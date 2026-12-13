import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import type { AppId, RunApp } from "../apps.ts";
import { buildOutput, careerLog, type LogLevel } from "../logcat.ts";
import Terminal from "./Terminal.tsx";
import DeviceMenu from "./DeviceMenu.tsx";
import ProfilerPanel from "./ProfilerPanel.tsx";
import DebugPanel from "./DebugPanel.tsx";
import type { DebugSession } from "../debug.ts";
import type { Device } from "../devices.ts";

export type BottomTab = "logcat" | "profiler" | "terminal" | "build" | "debug";

/** Time between two lines of the build output: the status bar's progress runner lasts as long as the build */
export const BUILD_LINE_MS = 110;

export interface BuildRequest {
    /** Device label at the time of the build, for the install/launch lines */
    device?: string;
    id: number;
    run: boolean;
    /** App being built (run configuration) */
    app?: RunApp;
    /** Run under the debugger: launch waiting for it, then pause on a breakpoint */
    debug?: boolean;
    /** God mode (Konami code): the build output appears at once */
    fast?: boolean;
}

interface BottomPanelProps {
    tab: BottomTab;
    onTabChange: (tab: BottomTab) => void;
    onCollapse: () => void;
    build: BuildRequest | null;
    /** The build has already finished (the panel was reopened): show its output, don't replay or report it */
    buildDone: boolean;
    onBuildFinished: (request: BuildRequest) => void;
    onOpen: (fileId: string) => void;
    onRun: (app?: AppId) => void;
    onBuild: () => void;
    onSearch: () => void;
    onFeedback: () => void;
    onReplayIntro: (origin?: { x: number; y: number }) => void;
    device: Device;
    onDeviceChange: (device: Device) => void;
    debug: DebugSession | null;
    onDebug: () => void;
    onResume: () => void;
    onStepOver: () => void;
    onStopDebug: () => void;
}

const TAB_LABELS: Record<BottomTab, { name: string; hint: string }> = {
    logcat: { name: "Logcat", hint: "career log" },
    profiler: { name: "Profiler", hint: "my tools" },
    terminal: { name: "Terminal", hint: "type help" },
    build: { name: "Build", hint: "build output" },
    debug: { name: "Debug", hint: "breakpoints" },
};

const LOG = careerLog();
const LEVELS: LogLevel[] = ["V", "D", "I", "W", "E"];
const LEVEL_CLASS: Record<LogLevel, string> = {
    V: "bg-[#3d3f43] text-ide-muted",
    D: "bg-[#2b4a6e] text-[#9fc7ff]",
    I: "bg-[#2f5233] text-[#9be3a1]",
    W: "bg-[#5c4b1a] text-[#f2d27a]",
    E: "bg-[#6b2a2a] text-[#ffb4ab]",
};

function useAutoScroll(dep: unknown) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ref.current?.scrollTo({ top: ref.current.scrollHeight });
    }, [dep]);
    return ref;
}

function Logcat({ device, onDeviceChange }: { device: Device; onDeviceChange: (device: Device) => void }) {
    // Stream the career log in, one entry at a time
    const [shown, setShown] = useState(0);
    const [query, setQuery] = useState("");
    const [minLevel, setMinLevel] = useState<LogLevel>("V");

    useEffect(() => {
        if (shown >= LOG.length) return;
        const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 400 : 350);
        return () => clearTimeout(id);
    }, [shown]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        const min = LEVELS.indexOf(minLevel);
        return LOG.slice(0, shown).filter(
            (e) => LEVELS.indexOf(e.level) >= min && (!q || `${e.tag} ${e.message}`.toLowerCase().includes(q))
        );
    }, [shown, query, minLevel]);

    const scrollRef = useAutoScroll(visible.length);

    return (
        <div className="flex h-full flex-col">
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ide-border px-2 py-1 text-[13px] text-ide-muted">
                <div className="hidden sm:block">
                    <DeviceMenu device={device} onChange={onDeviceChange} variant="chip" />
                </div>
                <label className="flex flex-1 items-center gap-1.5 rounded border border-ide-border px-2 py-0.5 focus-within:border-primary">
                    <FiSearch size={11} />
                    <span className="hidden font-mono text-syn-prop sm:inline">package:mine</span>
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Filter, e.g. Kotlin, Compose, MICLA"
                        className="min-w-0 flex-1 bg-transparent text-ide-text outline-none placeholder:text-ide-gutter"
                        aria-label="Filter log"
                    />
                </label>
                <select
                    value={minLevel}
                    onChange={(e) => setMinLevel(e.target.value as LogLevel)}
                    className="rounded border border-ide-border bg-ide-panel px-1.5 py-0.5 text-ide-text outline-none"
                    aria-label="Minimum log level"
                >
                    <option value="V">Verbose</option>
                    <option value="D">Debug</option>
                    <option value="I">Info</option>
                </select>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-auto py-1 font-mono text-[13.5px] leading-[1.7]">
                {visible.map((e, i) => (
                    <div key={i} className="flex gap-3 px-2 hover:bg-ide-hover">
                        <span className="hidden shrink-0 text-ide-gutter sm:inline">{e.date}</span>
                        <span className="hidden shrink-0 text-ide-gutter md:inline">1337-1337</span>
                        <span className="w-20 shrink-0 truncate text-syn-fn" title={e.tag}>{e.tag}</span>
                        <span className={`h-fit shrink-0 rounded px-1 text-[12.5px] font-semibold ${LEVEL_CLASS[e.level]}`}>{e.level}</span>
                        <span className="min-w-0 text-ide-text">{e.message}</span>
                    </div>
                ))}
                {shown < LOG.length && <div className="px-2 text-ide-gutter">▍</div>}
            </div>
        </div>
    );
}

function BuildLog({ build, done, onBuildFinished }: { build: BuildRequest | null; done: boolean; onBuildFinished: (r: BuildRequest) => void }) {
    const lines = useMemo(() => (build ? buildOutput(build.run, build.device, build.app, build.debug) : []), [build]);
    // A finished build (the panel was closed and reopened) shows its whole output instead of playing it again
    const [shown, setShown] = useState(() => (done ? lines.length : 0));
    const [prevBuild, setPrevBuild] = useState(build);
    const finishedRef = useRef<number | null>(done && build ? build.id : null);

    // Restart the animation when a new build is requested
    if (build !== prevBuild) {
        setPrevBuild(build);
        setShown(0);
    }

    useEffect(() => {
        if (!build) return;
        if (shown >= lines.length) {
            // Report each build exactly once, even if the parent re-renders
            if (finishedRef.current !== build.id) {
                finishedRef.current = build.id;
                onBuildFinished(build);
            }
            return;
        }
        const id = setTimeout(() => setShown((n) => n + 1), build.fast ? 0 : BUILD_LINE_MS);
        return () => clearTimeout(id);
    }, [build, shown, lines.length, onBuildFinished]);

    const scrollRef = useAutoScroll(shown);

    if (!build) {
        return <p className="p-3 font-mono text-[13px] text-ide-muted">Press ▶ Run or 🔨 Make Project to build the app.</p>;
    }

    return (
        <div ref={scrollRef} className="h-full overflow-auto p-2 font-mono text-[13.5px] leading-[1.7]">
            {lines.slice(0, shown).map((line, i) => (
                <div
                    key={i}
                    className={
                        line.startsWith("BUILD SUCCESSFUL") ? "font-semibold text-ide-run" : line.startsWith("$") ? "text-syn-fn" : "text-ide-text"
                    }
                >
                    {line || " "}
                </div>
            ))}
        </div>
    );
}

export default function BottomPanel({ tab, onTabChange, onCollapse, build, buildDone, onBuildFinished, onOpen, onRun, onBuild, onSearch, onFeedback, onReplayIntro, device, onDeviceChange, debug, onDebug, onResume, onStepOver, onStopDebug }: BottomPanelProps) {
    return (
        <div className="flex h-full flex-col border-t border-ide-border bg-ide-panel text-ide-text">
            <div data-tour="bottom-tabs" className="flex h-9 shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-ide-border px-2 text-[13px]">
                {(["logcat", "profiler", "terminal", "build", "debug"] as const).map((t) => (
                    <button
                        key={t}
                        onClick={() => onTabChange(t)}
                        className={`rounded px-2.5 py-1 ${tab === t ? "bg-ide-selected text-white" : "text-ide-muted hover:bg-ide-hover"}`}
                    >
                        {TAB_LABELS[t].name}
                        <span className="ml-1.5 hidden text-[11.5px] opacity-60 sm:inline">· {TAB_LABELS[t].hint}</span>
                    </button>
                ))}
                <div className="flex-1" />
                <button onClick={onCollapse} className="rounded p-1 text-ide-muted hover:bg-ide-hover" aria-label="Hide panel">
                    <FiChevronDown />
                </button>
            </div>
            <div className="min-h-0 flex-1 bg-ide-bg">
                {/* Logcat stays mounted so its stream keeps going while Build is shown */}
                <div className={tab === "logcat" ? "h-full" : "hidden"}><Logcat device={device} onDeviceChange={onDeviceChange} /></div>
                <div className={tab === "profiler" ? "h-full" : "hidden"}><ProfilerPanel active={tab === "profiler"} device={device} onOpen={onOpen} /></div>
                <div className={tab === "terminal" ? "h-full" : "hidden"}><Terminal onOpen={onOpen} onRun={onRun} onBuild={onBuild} onSearch={onSearch} onFeedback={onFeedback} onReplayIntro={onReplayIntro} /></div>
                <div className={tab === "build" ? "h-full" : "hidden"}><BuildLog build={build} done={buildDone} onBuildFinished={onBuildFinished} /></div>
                <div className={tab === "debug" ? "h-full" : "hidden"}>
                    <DebugPanel session={debug} onDebug={onDebug} onResume={onResume} onStepOver={onStepOver} onStop={onStopDebug} onOpen={onOpen} />
                </div>
            </div>
        </div>
    );
}
