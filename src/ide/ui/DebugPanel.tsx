import { useMemo, useState } from "react";
import { FiChevronDown, FiChevronRight, FiCornerDownRight, FiPlay, FiSquare } from "react-icons/fi";
import { VscDebugAlt, VscDebugStepOver } from "react-icons/vsc";
import { type DebugSession, type DebugVar, debugFrames, debugVariables, lineText } from "../debug.ts";
import { FILE_BY_ID } from "../files.tsx";
import RubberDuck from "./RubberDuck.tsx";

interface DebugPanelProps {
    session: DebugSession | null;
    onDebug: () => void;
    onResume: () => void;
    onStepOver: () => void;
    onStop: () => void;
    onOpen: (fileId: string) => void;
}

function Variable({ v, depth = 0 }: { v: DebugVar; depth?: number }) {
    const [open, setOpen] = useState(depth === 0 && !!v.children && v.children.length < 8);
    const valueClass = v.value.startsWith('"') ? "text-syn-str" : /^(\d|true|false|null)/.test(v.value) ? "text-syn-num" : "text-ide-text";
    return (
        <li>
            <button
                type="button"
                onClick={() => v.children && setOpen(!open)}
                className={`flex w-full items-start gap-1 py-px text-left ${v.children ? "hover:bg-ide-hover" : "cursor-default"}`}
                style={{ paddingLeft: depth * 14 + 4 }}
            >
                <span className="mt-[3px] w-3 shrink-0 text-ide-muted">{v.children ? open ? <FiChevronDown size={12} /> : <FiChevronRight size={12} /> : null}</span>
                <span className="min-w-0">
                    <span className="text-syn-prop">{v.name}</span>
                    <span className="text-ide-muted"> = </span>
                    <span className="text-ide-gutter">{"{"}{v.type}{"} "}</span>
                    <span className={valueClass}>{v.value}</span>
                </span>
            </button>
            {open && v.children && (
                <ul>
                    {v.children.map((c) => (
                        <Variable key={c.name} v={c} depth={depth + 1} />
                    ))}
                </ul>
            )}
        </li>
    );
}

/** Debug tool window: a toolbar to resume, step and stop, the frames and variables while paused, and a console. */
export default function DebugPanel({ session, onDebug, onResume, onStepOver, onStop, onOpen }: DebugPanelProps) {
    const [view, setView] = useState<"vars" | "console" | "duck">("vars");
    const vars = useMemo(() => (session ? debugVariables(session.fileId, session.app) : []), [session]);

    if (!session) {
        return (
            <div className="flex h-full flex-col sm:flex-row">
                <div className="flex shrink-0 flex-col items-center justify-center gap-3 p-4 text-center text-[13px] text-ide-muted sm:w-[min(40%,320px)] sm:border-r sm:border-ide-border">
                    <p>No debug session. Start one to pause on a breakpoint and look at the values inside the app.</p>
                    <button type="button" onClick={onDebug} className="inline-flex items-center gap-1.5 rounded border border-ide-border px-3 py-1 text-ide-text hover:bg-ide-hover">
                        <VscDebugAlt className="text-ide-run" /> Debug the app
                    </button>
                </div>
                {/* No debugger needed for this one */}
                <div className="min-h-0 flex-1">
                    <RubberDuck />
                </div>
            </div>
        );
    }

    const paused = session.line !== null;
    const file = FILE_BY_ID[session.fileId];
    const iconBtn = "grid h-7 w-7 place-items-center rounded hover:bg-ide-hover disabled:opacity-40 disabled:hover:bg-transparent";

    return (
        <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center gap-1 border-b border-ide-border px-2 py-0.5 text-[13px]">
                <button type="button" onClick={onResume} disabled={!paused} className={`${iconBtn} text-ide-run`} aria-label="Resume program (F9)" title="Resume program (F9)">
                    <FiPlay size={14} />
                </button>
                <button type="button" onClick={onStepOver} disabled={!paused} className={`${iconBtn} text-syn-fn`} aria-label="Step over (F8)" title="Step over (F8)">
                    <VscDebugStepOver size={16} />
                </button>
                <button type="button" onClick={onStop} className={`${iconBtn} text-[#e5534b]`} aria-label="Stop debugging" title="Stop debugging">
                    <FiSquare size={12} className="fill-current" />
                </button>
                <span className="mx-1 h-4 w-px bg-ide-border" />
                {(["vars", "console", "duck"] as const).map((v) => (
                    <button key={v} type="button" onClick={() => setView(v)} className={`rounded px-2 py-0.5 ${view === v ? "bg-ide-selected text-white" : "text-ide-muted hover:bg-ide-hover"}`}>
                        {v === "vars" ? "Threads & Variables" : v === "console" ? "Console" : "Duck"}
                    </button>
                ))}
                <span className="ml-auto hidden truncate pl-2 font-mono text-[12px] text-ide-muted sm:inline">
                    {paused ? (
                        <button type="button" onClick={() => onOpen(session.fileId)} className="hover:text-ide-text">
                            Paused at {file?.name}:{session.line}
                        </button>
                    ) : (
                        "Running"
                    )}
                </span>
            </div>

            {view === "duck" ? (
                <div className="min-h-0 flex-1">
                    <RubberDuck />
                </div>
            ) : view === "console" ? (
                <div className="min-h-0 flex-1 overflow-auto p-2 font-mono text-[13px] leading-[1.7]">
                    {session.console.map((line, i) => (
                        <div key={i} className={line.startsWith("Connected") || line.startsWith("Disconnected") ? "text-ide-muted" : line.includes("Breakpoint") ? "text-[#e5534b]" : "text-ide-text"}>
                            {line}
                        </div>
                    ))}
                </div>
            ) : !paused ? (
                <p className="p-3 font-mono text-[13px] text-ide-muted">The app is running. Add a breakpoint by clicking a line number, then press Debug again to pause there.</p>
            ) : (
                <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] font-mono text-[13px] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:grid-rows-1">
                    {/* Frames: the paused line on top */}
                    <ul className="max-h-28 overflow-auto border-b border-ide-border py-1 sm:max-h-none sm:border-b-0 sm:border-r">
                        {debugFrames(session).map((f, i) => (
                            <li key={f} className={`flex items-center gap-1.5 truncate px-2 py-px ${i === 0 ? "bg-ide-selected text-white" : "text-ide-muted"}`} title={f}>
                                {i === 0 && <FiCornerDownRight size={11} className="shrink-0" />}
                                {f}
                            </li>
                        ))}
                    </ul>
                    <div className="min-h-0 overflow-auto py-1">
                        <p className="truncate px-2 pb-1 text-[12px] text-ide-gutter" title={lineText(session.fileId, session.line!)}>
                            {session.line}: {lineText(session.fileId, session.line!).trim()}
                        </p>
                        <ul>
                            {vars.map((v) => (
                                <Variable key={v.name} v={v} />
                            ))}
                        </ul>
                    </div>
                </div>
            )}
        </div>
    );
}
