import { Fragment, type MouseEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FiChevronRight, FiCode, FiColumns, FiImage, FiX } from "react-icons/fi";
import { FILE_BY_ID, type IdeFile, type PreviewContext } from "../files.tsx";
import { TOKEN_CLASS } from "../tokens.ts";
import FileIcon from "./FileIcon.tsx";
import PhoneShell from "../phone/PhoneShell.tsx";
import { type Device, foldedForm } from "../devices.ts";
import { MdDevicesFold } from "react-icons/md";
import type { AppId } from "../apps.ts";
import EasyKitchenApp from "../apps/easykitchen/EasyKitchenApp.tsx";
import AinaaApp from "../apps/ainaa/AinaaApp.tsx";
import SlikooApp from "../apps/slikoo/SlikooApp.tsx";
import HisnApp from "../apps/hisn/HisnApp.tsx";
import MineApp from "../apps/mine/MineApp.tsx";
import BeadsLeadsApp from "../apps/beadsleads/BeadsLeadsApp.tsx";
import { APP_BY_ID, APPS } from "../apps.ts";
import { AppIconSmall } from "./RunConfigMenu.tsx";
import { K_PATH } from "../../components/logoPath.ts";
import IdleScreen from "./IdleScreen.tsx";
import { type ConflictTone, useMergeConflict, withConflict } from "../mergeConflict.ts";
import { lintWarnings } from "../lint.ts";
import { toast } from "../../utils/toast.ts";
import CodeContextMenu from "./CodeContextMenu.tsx";
import { ConflictActions, WarningsBadge } from "./CodeJokes.tsx";
import { codeMenu, copyNote, copyText } from "./codeMenu.ts";
import { useExpressiveScrollbar } from "../../utils/expressiveScrollbar.ts";
import { unlock } from "../../utils/achievements.ts";

export type ViewMode = "code" | "split" | "design";

interface EditorProps extends PreviewContext {
    openTabs: string[];
    activeId: string | null;
    mode: ViewMode;
    isDesktop: boolean;
    selectedLine: number | null;
    onSelect: (fileId: string) => void;
    onClose: (fileId: string) => void;
    onModeChange: (mode: ViewMode) => void;
    onLineSelect: (line: number) => void;
    /** Bumped when Run finishes: the phone plays its launch screen */
    launchKey: number;
    device: Device;
    /** App the emulator is running (run configuration); null once stopped */
    runningApp: AppId | null;
    onRunApp: (id: AppId) => void;
    breakpoints: Record<string, number[]>;
    onToggleBreakpoint: (fileId: string, line: number) => void;
    /** Where the debugger is paused, if anywhere */
    paused: { fileId: string; line: number } | null;
}

interface CodeViewProps {
    file: IdeFile;
    selectedLine: number | null;
    onLineSelect: (line: number) => void;
    /** Breakpoint lines of this file; clicking a line number toggles one */
    breakpoints: number[];
    onToggleBreakpoint: (line: number) => void;
    /** Line the debugger is paused on in this file */
    pausedLine: number | null;
    /** "Run '<File>'" in the right-click menu */
    onRunFile: () => void;
}

const NO_TONES: Record<number, ConflictTone> = {};
const TONE_CLASS: Record<ConflictTone, string> = {
    "marker-head": "egg-ed-marker egg-ed-marker-current",
    current: "egg-ed-current",
    "marker-mid": "egg-ed-marker",
    incoming: "egg-ed-incoming",
    "marker-end": "egg-ed-marker egg-ed-marker-incoming",
};

/** "Line n of total" for the code scrollbar's fast-scroll bubble: the first line in view */
function lineInView(scroller: HTMLElement) {
    const top = scroller.getBoundingClientRect().top + 8;
    const lines = scroller.querySelectorAll<HTMLElement>("[data-line]");
    let n = 1;
    for (const el of lines) {
        if (el.getBoundingClientRect().bottom > top) {
            n = Number(el.dataset.line) || n;
            break;
        }
    }
    return `Line ${n} of ${lines.length}`;
}

function CodeView({ file, selectedLine, onLineSelect, breakpoints, onToggleBreakpoint, pausedLine, onRunFile }: CodeViewProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    // M3 Expressive scrollbar; dragging it shows the line at the top of the view
    useExpressiveScrollbar(scrollRef, { tone: "gold", label: lineInView });
    // The terminal's secret `git merge` puts README.md in conflict until a side is accepted
    const conflict = useMergeConflict();
    const { code, tones, at } = useMemo(
        () => (file.id === "readme" && conflict ? withConflict(file.code) : { code: file.code, tones: NO_TONES, at: -1 }),
        [file, conflict],
    );
    const gutter = String(code.length).length;
    // Joke inspections: wavy underlines with a tooltip, and a count in the corner that cycles through them
    const warnings = useMemo(() => lintWarnings(file.id, file.code), [file]);
    const warnAt = useMemo(() => new Map(warnings.map((w, i) => [`${w.line}:${w.token}`, i])), [warnings]);
    const [warnCursor, setWarnCursor] = useState({ file: "", index: -1 });
    const nextWarning = () => {
        const index = ((warnCursor.file === file.id ? warnCursor.index : -1) + 1) % warnings.length;
        setWarnCursor({ file: file.id, index });
        const el = scrollRef.current?.querySelector<HTMLElement>(`[data-warn="${index}"]`);
        el?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        el?.focus({ preventScroll: true });
    };
    const [menu, setMenu] = useState<{ x: number; y: number; width: number; height: number; line: number; selection: string } | null>(null);
    const closeMenu = useCallback(() => {
        setMenu(null);
        scrollRef.current?.focus({ preventScroll: true });
    }, []);

    // Bring the paused line into view
    useEffect(() => {
        if (pausedLine) scrollRef.current?.querySelector(`[data-line="${pausedLine}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, [pausedLine, file.id]);

    // Copying code (keyboard or the browser's menu) gets a friendly note; what's copied is left alone
    useEffect(() => {
        const onCopy = () => {
            const sel = document.getSelection();
            if (sel?.toString().trim() && sel.anchorNode && scrollRef.current?.contains(sel.anchorNode)) toast(copyNote());
        };
        document.addEventListener("copy", onCopy);
        return () => document.removeEventListener("copy", onCopy);
    }, []);

    const lineText = (line: number) => (code[line - 1] ?? []).map(([, v]) => v).join("");
    const openMenu = (e: MouseEvent) => {
        const box = boxRef.current?.getBoundingClientRect();
        if (!box) return;
        e.preventDefault();
        const sel = document.getSelection();
        const selection = sel?.anchorNode && scrollRef.current?.contains(sel.anchorNode) ? sel.toString() : "";
        const row = (e.target as HTMLElement).closest<HTMLElement>("[data-line]");
        // From the keyboard (the menu key) there is no pointer: open near the top left
        const keyboard = e.clientX === 0 && e.clientY === 0;
        const clamp = (v: number, max: number) => Math.min(Math.max(v, 4), max - 4);
        setMenu({
            x: keyboard ? 48 : clamp(e.clientX - box.left, box.width),
            y: keyboard ? 24 : clamp(e.clientY - box.top, box.height),
            width: box.width,
            height: box.height,
            line: Number(row?.dataset.line ?? selectedLine ?? 1),
            selection,
        });
    };

    return (
        <div ref={boxRef} className="relative h-full">
            <div
                ref={scrollRef}
                tabIndex={0}
                aria-label={`Code of ${file.name}`}
                onContextMenu={openMenu}
                onScroll={menu ? closeMenu : undefined}
                className="relative h-full overflow-auto py-2 font-mono text-[14px] leading-[1.6] outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--color-ide-selected)]"
            >
                {code.map((line, i) => {
                    // Wrapped continuation lines align with the line's own indentation
                    const lead = line[0]?.[0] === "plain" ? (line[0][1].match(/^ */)?.[0].length ?? 0) : 0;
                    const tone = tones[i];
                    return (
                    <Fragment key={i}>
                    {i === at && (
                        <div className="flex select-none font-sans text-[12px] leading-[1.9]">
                            <span className="shrink-0" style={{ width: `${gutter + 3}ch` }} aria-hidden />
                            <ConflictActions />
                        </div>
                    )}
                    <div
                        data-line={i + 1}
                        onClick={() => onLineSelect(i + 1)}
                        className={`flex ${pausedLine === i + 1 ? "bg-[#2d4f7c]/70" : breakpoints.includes(i + 1) ? "bg-[#e5534b]/15" : tone ? TONE_CLASS[tone] : selectedLine === i + 1 ? "bg-ide-line" : ""}`}
                    >
                        {/* Line number; click it to set or clear a breakpoint (a red dot), as in the IDE */}
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleBreakpoint(i + 1);
                            }}
                            className="group/bp sticky left-0 shrink-0 select-none bg-inherit pl-3 pr-4 text-right text-ide-gutter hover:text-ide-text"
                            style={{ width: `${gutter + 3}ch` }}
                            aria-label={`${breakpoints.includes(i + 1) ? "Remove" : "Add"} breakpoint on line ${i + 1}`}
                            title={breakpoints.includes(i + 1) ? "Remove breakpoint" : "Add breakpoint"}
                        >
                            <span className="relative inline-block">
                                {breakpoints.includes(i + 1) ? (
                                    <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e5534b] shadow-[0_0_0_2px_rgba(229,83,75,0.25)]" />
                                ) : (
                                    <span className="absolute left-1/2 top-1/2 hidden h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e5534b]/40 group-hover/bp:block" />
                                )}
                                <span className={breakpoints.includes(i + 1) ? "invisible" : "group-hover/bp:invisible"}>{i + 1}</span>
                            </span>
                            {pausedLine === i + 1 && <span className="absolute left-0.5 top-1/2 -translate-y-1/2 text-[11px] text-[#7fb2ff]">▶</span>}
                        </button>
                        {/* Soft-wrap long lines, keeping the indent */}
                        <span className="min-w-0 whitespace-pre-wrap break-words pr-6" style={{ paddingLeft: `${lead}ch`, textIndent: `-${lead}ch` }}>
                            {line.length === 0
                                ? " "
                                : line.map(([kind, value], j) => {
                                      const w = warnAt.get(`${i}:${j}`);
                                      if (w === undefined || tone) return <span key={j} className={TOKEN_CLASS[kind]}>{value}</span>;
                                      const { start, end, message } = warnings[w];
                                      // The tooltip is CSS content (data-tip), so copying the code never picks it up
                                      return (
                                          <span key={j} className={TOKEN_CLASS[kind]}>
                                              {value.slice(0, start)}
                                              <span tabIndex={0} data-warn={w} data-tip={message} className="egg-ed-warn">{value.slice(start, end)}</span>
                                              {value.slice(end)}
                                          </span>
                                      );
                                  })}
                        </span>
                    </div>
                    </Fragment>
                    );
                })}
            </div>
            {warnings.length > 0 && <WarningsBadge count={warnings.length} onNext={nextWarning} />}
            {menu && (
                <CodeContextMenu
                    x={menu.x}
                    y={menu.y}
                    bounds={{ width: menu.width, height: menu.height }}
                    onClose={closeMenu}
                    items={codeMenu({
                        fileName: file.name,
                        onCopy: () => copyText(menu.selection || lineText(menu.line)),
                        onRun: onRunFile,
                    })}
                />
            )}
        </div>
    );
}

/** Zoom limits for the emulator: it may shrink on small screens and grow on large ones */
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.8;
const FIT_PADDING = 32;

/**
 * Zooms the emulator so the whole device fills the preview's space, whatever the screen: a phone browser, a laptop
 * or a large monitor, with or without the bottom panel. The device keeps its own size inside (CSS zoom), so its
 * apps lay out the same; code that mixes pointer and layout pixels uses utils/screenScale.
 */
function FitDevice({ children }: { children: ReactNode }) {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1);
    useLayoutEffect(() => {
        const box = outer.current;
        const content = inner.current;
        if (!box || !content) return;
        const fit = () => {
            const frame = content.querySelector<HTMLElement>(".device-frame");
            if (!frame?.offsetWidth) return;
            const z = Math.min((box.clientWidth - FIT_PADDING) / frame.offsetWidth, (box.clientHeight - FIT_PADDING) / frame.offsetHeight);
            setZoom(Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z)) * 100) / 100);
        };
        const ro = new ResizeObserver(fit);
        ro.observe(box);
        // The frame animates to a new device's size
        const watchFrame = () => {
            const frame = content.querySelector(".device-frame");
            if (frame) ro.observe(frame);
        };
        watchFrame();
        const mo = new MutationObserver(() => {
            watchFrame();
            fit();
        });
        mo.observe(content, { childList: true, subtree: true });
        fit();
        return () => {
            ro.disconnect();
            mo.disconnect();
        };
    }, []);
    return (
        <div ref={outer} className="grid flex-1 grid-cols-[minmax(0,1fr)] place-items-center overflow-hidden p-4">
            <div ref={inner} className="w-max" style={{ zoom }}>
                {children}
            </div>
        </div>
    );
}

const FOLD_KEY = "kvrae-folded";
const FOLD_CLOSE_MS = 620;
const FOLD_WAKE_MS = 480;
const FOLD_OPEN_MS = 760;

/**
 * Folding the foldable: folded, the emulator shows its narrow cover screen (phone layout); unfolded, the big inner
 * screen. The fold plays in steps (foldPhase): the right half swings closed, then the cover screen wakes; unfolding
 * swings it open while the frame grows. Kept in localStorage, like the device.
 */
function useFold(device: Device) {
    const [folded, setFolded] = useState(() => localStorage.getItem(FOLD_KEY) === "1");
    const [phase, setPhase] = useState<Device["foldPhase"]>();
    const timers = useRef<number[]>([]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    const canFold = !!device.cover;

    const toggle = () => {
        if (!canFold || phase) return;
        const next = !folded;
        localStorage.setItem(FOLD_KEY, next ? "1" : "0");
        if (next) unlock("origami");
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setFolded(next);
        if (next) {
            setPhase("folding");
            timers.current = [
                window.setTimeout(() => {
                    setFolded(true);
                    setPhase("waking");
                }, FOLD_CLOSE_MS),
                window.setTimeout(() => setPhase(undefined), FOLD_CLOSE_MS + FOLD_WAKE_MS),
            ];
        } else {
            setFolded(false);
            setPhase("unfolding");
            timers.current = [window.setTimeout(() => setPhase(undefined), FOLD_OPEN_MS)];
        }
    };

    const shown = useMemo(() => {
        const form = canFold && folded ? foldedForm(device) : device;
        return phase ? { ...form, foldPhase: phase } : form;
    }, [device, canFold, folded, phase]);
    return { shown, canFold, folded, busy: !!phase, toggle };
}

interface PreviewPaneProps {
    file: IdeFile;
    ctx: PreviewContext;
    launchKey: number;
    device: Device;
    runningApp: AppId | null;
    onRunApp: (id: AppId) => void;
    /** Opens a file with its code in view (the phone's long-press "See the code") */
    onShowCode: (fileId: string) => void;
}

export function PreviewPane({ file, ctx, launchKey, device: chosen, runningApp, onRunApp, onShowCode }: PreviewPaneProps) {
    // README is a document; every other preview is the emulator, showing whichever app was run last
    // After Stop nothing runs: the emulator shows its idle home screen
    const stopped = !file.previewIsDocument && runningApp === null;
    const otherApp = !file.previewIsDocument && runningApp !== null && runningApp !== "kvrae";
    const fold = useFold(chosen);
    const device = fold.shown;
    return (
        <div className="flex h-full flex-col bg-ide-preview">
            <div className="flex h-8 shrink-0 items-center gap-2 border-b border-ide-border px-3 font-mono text-[12.5px] text-ide-muted">
                <span className={`h-2 w-2 rounded-full ${stopped ? "bg-ide-gutter" : "bg-ide-run"}`} />
                {stopped ? (
                    <span className="truncate">Emulator · no app running</span>
                ) : otherApp && runningApp ? (
                    <>
                        <AppIconSmall id={runningApp} className="h-3.5 w-3.5" />
                        <span className="truncate">{APP_BY_ID[runningApp].previewName}</span>
                        <button
                            type="button"
                            onClick={() => onRunApp("kvrae")}
                            className="ml-auto shrink-0 rounded border border-ide-border px-2 py-0.5 font-sans text-[12px] text-ide-text hover:bg-ide-hover"
                            title="Run my portfolio app on the emulator again"
                        >
                            Run portfolio app
                        </button>
                    </>
                ) : (
                    file.previewName
                )}
                {fold.canFold && !file.previewIsDocument && (
                    <button
                        type="button"
                        onClick={fold.toggle}
                        disabled={fold.busy}
                        aria-pressed={fold.folded}
                        className={`${otherApp ? "" : "ml-auto"} inline-flex shrink-0 items-center gap-1.5 rounded border border-ide-border px-2 py-0.5 font-sans text-[12px] text-ide-text hover:bg-ide-hover disabled:opacity-60`}
                        title={fold.folded ? "Open the foldable to its big inner screen" : "Fold the device to its cover screen"}
                    >
                        <MdDevicesFold size={14} className={fold.folded ? "" : "text-primary"} /> {fold.folded ? "Unfold" : "Fold"}
                    </button>
                )}
            </div>
            {file.previewIsDocument ? (
                <div className="flex-1 overflow-auto">
                    <div key={file.id} className="contents">{file.renderPreview(ctx)}</div>
                </div>
            ) : (
                <FitDevice>
                    {stopped ? (
                        <IdleScreen device={device} onRunApp={onRunApp} />
                    ) : otherApp ? (
                        runningApp === "hisn" ? (
                            <HisnApp device={device} launchKey={launchKey} />
                        ) : runningApp === "ainaa" ? (
                            <AinaaApp device={device} launchKey={launchKey} />
                        ) : runningApp === "slikoo" ? (
                            <SlikooApp device={device} launchKey={launchKey} />
                        ) : runningApp === "mine" ? (
                            <MineApp device={device} launchKey={launchKey} />
                        ) : runningApp === "beadsleads" ? (
                            <BeadsLeadsApp device={device} launchKey={launchKey} />
                        ) : (
                            <EasyKitchenApp device={device} launchKey={launchKey} />
                        )
                    ) : (
                        // The phone stays mounted; only the screen inside it changes (keyed, so its state resets)
                        <PhoneShell screenKey={file.id} tab={file.phoneTab ?? "home"} detail={!!file.phoneDetail} onOpen={ctx.onOpen} onFeedback={ctx.onFeedback} onRunApp={onRunApp} device={device} launchKey={launchKey} onShowCode={onShowCode}>
                            {file.renderPreview(ctx)}
                        </PhoneShell>
                    )}
                </FitDevice>
            )}
        </div>
    );
}

/** A video file (res/raw/intro.mp4): played full width, letterboxed to the pane, with no code or phone beside it */
function MediaPane({ file, ctx }: { file: IdeFile; ctx: PreviewContext }) {
    return (
        <div className="flex min-w-0 flex-1 flex-col bg-ide-preview">
            <div className="flex h-8 shrink-0 items-center gap-2 border-b border-ide-border px-3 font-mono text-[12.5px] text-ide-muted">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="truncate">{file.name} · 1920×1080 · {file.label}</span>
            </div>
            <div className="grid min-h-0 flex-1 place-items-center p-3 [container-type:size] sm:p-6">
                <div key={file.id} className="w-[min(100cqw,calc(100cqh*16/9))]">{file.renderPreview(ctx)}</div>
            </div>
        </div>
    );
}

const MODES: { mode: ViewMode; label: string; icon: typeof FiCode; desktopOnly?: boolean }[] = [
    { mode: "code", label: "Code", icon: FiCode },
    { mode: "split", label: "Split", icon: FiColumns, desktopOnly: true },
    { mode: "design", label: "Design", icon: FiImage },
];

export default function Editor(props: EditorProps) {
    const { openTabs, activeId, mode, isDesktop, selectedLine, onSelect, onClose, onModeChange, onLineSelect, onOpen, onRun, onFeedback } = props;
    const file = activeId ? FILE_BY_ID[activeId] : null;
    // Split needs width; phones fall back to Design
    const effectiveMode: ViewMode = mode === "split" && !isDesktop ? "design" : mode;
    const ctx = { onOpen, onRun, onFeedback };
    // From the phone: open a file and make sure its code shows (Design has none: Split on desktop, Code on phones)
    const showCode = (fileId: string) => {
        onOpen(fileId);
        if (effectiveMode === "design") onModeChange(isDesktop ? "split" : "code");
    };
    // Keep the open file's tab in view: on a phone the strip is narrower than a couple of tabs
    const tabsRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        tabsRef.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, [activeId, openTabs.length]);

    return (
        <div className="flex h-full min-w-0 flex-col bg-ide-bg">
            {/* Tabs */}
            <div className="flex h-10 shrink-0 items-stretch border-b border-ide-border bg-ide-panel">
                <div ref={tabsRef} className="flex min-w-0 flex-1 overflow-x-auto">
                    {openTabs.map((id) => {
                        const tab = FILE_BY_ID[id];
                        const active = id === activeId;
                        return (
                            <div
                                key={id}
                                data-active={active || undefined}
                                className={`group flex shrink-0 items-center gap-1.5 border-r border-ide-border pl-3 pr-1.5 text-[14px] ${
                                    active ? "border-b-2 border-b-primary bg-ide-bg text-white" : "text-ide-muted hover:bg-ide-hover"
                                }`}
                                onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); onClose(id); } }}
                            >
                                <button onClick={() => onSelect(id)} className="flex items-center gap-1.5 py-1" title={`${tab.name}: ${tab.label}`}>
                                    <FileIcon lang={tab.lang} appIcon={tab.appIcon} />
                                    {tab.name}
                                </button>
                                <button onClick={() => onClose(id)} className="rounded p-0.5 opacity-60 hover:bg-ide-hover hover:opacity-100" aria-label={`Close ${tab.name}`}>
                                    <FiX size={12} />
                                </button>
                            </div>
                        );
                    })}
                </div>
                {file && file.lang !== "video" && (
                    <div data-tour="modes" className="flex shrink-0 items-center gap-0.5 px-2">
                        {MODES.filter((m) => isDesktop || !m.desktopOnly).map(({ mode: m, label, icon: Icon }) => (
                            <button
                                key={m}
                                onClick={() => onModeChange(m)}
                                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[13px] ${
                                    effectiveMode === m ? "bg-ide-selected text-white" : "text-ide-muted hover:bg-ide-hover"
                                }`}
                                aria-pressed={effectiveMode === m}
                            >
                                <Icon size={12} /> <span className={isDesktop ? "" : "sr-only"}>{label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Breadcrumbs */}
            {file && (
                <nav aria-label="File path" className="flex h-8 shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-ide-border px-3 text-[12.5px] text-ide-muted">
                    {["KvRae", ...file.dir].map((segment) => (
                        <span key={segment} className="inline-flex items-center gap-1">
                            {segment} <FiChevronRight size={10} />
                        </span>
                    ))}
                    <span className="inline-flex items-center gap-1 text-ide-text"><FileIcon lang={file.lang} appIcon={file.appIcon} /> {file.name}</span>
                    <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[11.5px] font-medium text-primary">{file.label}</span>
                </nav>
            )}

            {/* Content */}
            {!file ? (
                <div className="grid flex-1 place-items-center text-center text-[15px] text-ide-muted">
                    <div className="space-y-2">
                        <p>No files are open</p>
                        <p>Pick a file in the project tree, or <button onClick={() => onOpen("readme")} className="text-syn-fn hover:underline">open README.md</button></p>
                    </div>
                </div>
            ) : file.lang === "video" ? (
                <div className="flex min-h-0 flex-1">
                    <MediaPane file={file} ctx={ctx} />
                </div>
            ) : (
                <div className="flex min-h-0 flex-1">
                    {effectiveMode !== "design" && (
                        <div className={`relative isolate bg-ide-bg ${effectiveMode === "split" ? "w-1/2 min-w-0 border-r border-ide-border" : "w-full min-w-0"}`}>
                            {/* My logo, big and faint behind the code; it stays put while the code scrolls */}
                            <svg viewBox="0 0 127 131" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[min(55%,380px)] -translate-x-1/2 -translate-y-1/2 opacity-[0.05]" fill="none" aria-hidden>
                                <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" stroke="#F4CE14" strokeWidth="7" />
                                <path d={K_PATH} fill="#F4CE14" />
                            </svg>
                            <CodeView
                                file={file}
                                selectedLine={selectedLine}
                                onLineSelect={onLineSelect}
                                breakpoints={props.breakpoints[file.id] ?? []}
                                onToggleBreakpoint={(line) => props.onToggleBreakpoint(file.id, line)}
                                pausedLine={props.paused?.fileId === file.id ? props.paused.line : null}
                                onRunFile={() => props.onRunApp(APPS.find((a) => a.launchFile === file.id)?.id ?? "kvrae")}
                            />
                        </div>
                    )}
                    {effectiveMode !== "code" && (
                        <div className={effectiveMode === "split" ? "w-1/2 min-w-0" : "w-full min-w-0"}>
                            <PreviewPane file={file} ctx={ctx} launchKey={props.launchKey} device={props.device} runningApp={props.runningApp} onRunApp={props.onRunApp} onShowCode={showCode} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
