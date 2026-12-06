import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import { experience, toolLanes, tools, type Tool } from "../../utils/content.ts";
import { type Device, deviceLabel } from "../devices.ts";

const companies = new Set(experience.map((e) => e.company));
const laneColor = (id: string) => `var(--color-${toolLanes.find((l) => l.id === id)?.color ?? "ide-muted"})`;

/**
 * Activity chart for a lane: a deterministic wavy area, drawn twice side by side so it can scroll
 * forever with a translateX(-50%) loop (GPU transform, no re-render).
 */
function laneChart(seed: number) {
    const width = 800;
    const step = 20;
    const ys = Array.from({ length: width / step }, (_, i) => {
        const v = Math.sin(i * 0.55 + seed * 1.7) * 0.5 + Math.sin(i * 1.9 + seed * 3.1) * 0.3 + Math.sin(i * 0.13 + seed) * 0.2;
        return (0.55 - v * 0.35).toFixed(3);
    });
    const line = [0, 1]
        .flatMap((copy) => ys.map((y, i) => `${copy * width + i * step} ${y}`))
        .concat(`${2 * width} ${ys[0]}`);
    return { line: `M${line.join("L")}`, area: `M0 1L${line.join("L")}L${2 * width} 1Z`, width: 2 * width };
}

function useElapsed(active: boolean) {
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        if (!active) return;
        const id = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(id);
    }, [active]);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

interface ProfilerPanelProps {
    active: boolean;
    device: Device;
    onOpen: (fileId: string) => void;
}

/** Profiler-style view of the tools I use: one lane per category, each tool an event on its lane. */
export default function ProfilerPanel({ active, device, onOpen }: ProfilerPanelProps) {
    const [selected, setSelected] = useState<Tool>(tools[0]);
    const elapsed = useElapsed(active);
    const charts = useMemo(() => toolLanes.map((_, i) => laneChart(i + 1)), []);

    return (
        <div className="flex h-full flex-col text-[13.5px]">
            <div className="flex h-8 shrink-0 items-center gap-3 border-b border-ide-border px-3 text-[12.5px] text-ide-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-error">
                    <span className="profiler-rec h-2 w-2 rounded-full bg-current" /> Recording
                </span>
                <span className="font-mono text-ide-text">{elapsed}</span>
                <span className="hidden truncate sm:inline">Session: KvRae · {deviceLabel(device)}</span>
                <span className="ml-auto shrink-0">
                    {tools.length} tools · {toolLanes.length} lanes
                </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                {/* Lanes */}
                <div className="min-h-0 flex-1 overflow-auto" role="list" aria-label="Tools by category">
                    {toolLanes.map((lane, li) => {
                        const laneTools = tools.filter((t) => t.lane === lane.id);
                        const color = laneColor(lane.id);
                        const chart = charts[li];
                        return (
                            <div key={lane.id} role="listitem" className="flex min-h-[44px] border-b border-ide-border/70">
                                <div className="flex w-32 shrink-0 flex-col justify-center border-r border-ide-border/70 px-3 py-1.5 sm:w-52">
                                    <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide" style={{ color }}>
                                        <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
                                        <span className="truncate">{lane.label}</span>
                                    </span>
                                    <span className="text-[11.5px] text-ide-gutter">
                                        {laneTools.length} {laneTools.length === 1 ? "tool" : "tools"}
                                    </span>
                                </div>
                                <div className="relative min-w-0 flex-1 overflow-hidden">
                                    {/* Scrolling activity chart (decorative) */}
                                    <div
                                        className="profiler-chart pointer-events-none absolute inset-y-0 left-0 w-[200%]"
                                        style={{ animationDuration: `${14 + li * 2.5}s` } as CSSProperties}
                                        aria-hidden
                                    >
                                        <svg viewBox={`0 0 ${chart.width} 1`} preserveAspectRatio="none" className="h-full w-full">
                                            <path d={chart.area} fill={color} fillOpacity="0.1" />
                                            <path d={chart.line} fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                                        </svg>
                                    </div>
                                    <div className="relative flex flex-wrap items-center gap-1.5 px-3 py-2">
                                        {laneTools.map((tool, ti) => {
                                            const isSelected = tool === selected;
                                            return (
                                                <button
                                                    key={tool.name}
                                                    type="button"
                                                    onClick={() => setSelected(tool)}
                                                    aria-pressed={isSelected}
                                                    style={{ borderLeftColor: color, "--i": li * 2 + ti } as CSSProperties}
                                                    className={`profiler-chip inline-flex items-center rounded-md border border-l-[3px] px-2.5 py-0.5 text-[13px] backdrop-blur-[2px] transition-colors ${
                                                        isSelected ? "border-ide-text/40 bg-ide-selected text-white" : "border-ide-border bg-ide-panel/80 text-ide-text hover:bg-ide-hover"
                                                    }`}
                                                >
                                                    {tool.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Details of the selected tool */}
                <aside key={selected.name} className="profiler-detail max-h-[45%] shrink-0 overflow-auto border-t border-ide-border bg-ide-panel/60 p-4 md:max-h-none md:w-80 md:border-l md:border-t-0" aria-live="polite">
                    <p className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: laneColor(selected.lane) }}>
                        {toolLanes.find((l) => l.id === selected.lane)?.label}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-white">{selected.name}</h3>
                    <p className="mt-2 leading-relaxed">{selected.use}</p>
                    <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-wider text-ide-muted">Where I've used it</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {selected.where.map((place) =>
                            companies.has(place) ? (
                                <button
                                    key={place}
                                    type="button"
                                    onClick={() => onOpen("experience")}
                                    title="Open my work experience"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-ide-border px-2.5 py-0.5 text-[12.5px] text-ide-text hover:border-primary hover:text-primary"
                                >
                                    {place} <FiExternalLink size={11} />
                                </button>
                            ) : (
                                <span key={place} className="rounded-full bg-ide-hover px-2.5 py-0.5 text-[12.5px] text-ide-muted">
                                    {place}
                                </span>
                            )
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
