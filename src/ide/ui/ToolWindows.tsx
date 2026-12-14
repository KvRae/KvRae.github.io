import { type ReactNode, useState } from "react";
import type { IconType } from "react-icons";
import { FiChevronDown, FiChevronRight, FiMinus, FiPlay, FiTool } from "react-icons/fi";
import { VscSourceControl } from "react-icons/vsc";
import { AppIcon, Logo } from "../../components/ui.tsx";
import { projects } from "../../utils/projects.ts";
import { APPS, type RunApp } from "../apps.ts";
import { DEVICES, type Device } from "../devices.ts";
import { pascal } from "../tokens.ts";

/* ---------- Tool window stripes (the icon bars on both sides of the window) ---------- */

export interface StripeItem {
    id: string;
    label: string;
    icon: IconType;
    active?: boolean;
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
    tour?: string;
}

function StripeButton({ item }: { item: StripeItem }) {
    const Icon = item.icon;
    return (
        <button
            type="button"
            onClick={item.onClick}
            data-tour={item.tour}
            aria-label={item.label}
            aria-pressed={item.active}
            title={item.label}
            className={`grid h-8 w-8 place-items-center rounded-md transition-colors ${item.active ? "bg-ide-selected text-white" : "text-ide-muted hover:bg-ide-hover hover:text-ide-text"}`}
        >
            <Icon size={17} />
        </button>
    );
}

/** A stripe: tool windows at the top, a separator, more at the bottom */
export function ToolStripe({ side, top, bottom, className = "" }: { side: "left" | "right"; top: StripeItem[]; bottom: StripeItem[]; className?: string }) {
    return (
        <nav
            aria-label={side === "left" ? "Tool windows" : "More tool windows"}
            className={`flex w-11 shrink-0 flex-col items-center gap-1 bg-ide-toolbar py-1.5 ${side === "left" ? "border-r" : "border-l"} border-ide-border ${className}`}
        >
            {top.map((item) => (
                <StripeButton key={item.id} item={item} />
            ))}
            <span className="flex-1" />
            {bottom.length > 0 && <span className="my-1 h-px w-5 bg-ide-border" />}
            {bottom.map((item) => (
                <StripeButton key={item.id} item={item} />
            ))}
        </nav>
    );
}

/** Tool window header: title, optional extra, and the hide button */
export function Header({ title, children, onHide }: { title: string; children?: ReactNode; onHide: () => void }) {
    return (
        <div className="flex h-10 shrink-0 items-center gap-2 px-3 text-[13px] font-semibold">
            <span>{title}</span>
            {children}
            <span className="flex-1" />
            <button type="button" onClick={onHide} className="rounded p-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label={`Hide ${title}`} title="Hide">
                <FiMinus size={13} />
            </button>
        </div>
    );
}

function Section({ title, children, defaultOpen = true, plain = false }: { title: string; children: ReactNode; defaultOpen?: boolean; plain?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <section>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`flex w-full items-center gap-1.5 px-2 py-1 text-left hover:bg-ide-hover ${plain ? "text-ide-text" : "text-[12.5px] font-semibold uppercase tracking-wide text-ide-muted"}`}>
                {open ? <FiChevronDown size={12} /> : <FiChevronRight size={12} />}
                {title}
            </button>
            {open && children}
        </section>
    );
}

/* ---------- Git: the portfolio's branches ---------- */
// Plain rows on purpose: no links to the repo and no commit log, so the site never leads visitors to its source (and the easter-egg spoilers)

const CURRENT_BRANCH = "android-site";
const BRANCHES = [
    { name: "android-site", note: "this IDE portfolio" },
    { name: "android-site-clean", note: "simpler Material version" },
    { name: "react-v2", note: "retro desktop-OS portfolio" },
];

export function GitPanel({ onHide }: { onHide: () => void }) {
    return (
        <div data-tour="git" className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text">
            <Header title="Git" onHide={onHide}>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-normal text-ide-muted">
                    <VscSourceControl size={12} /> {CURRENT_BRANCH}
                </span>
            </Header>
            <div className="min-h-0 flex-1 overflow-y-auto pb-4">
                <Section title="Branches">
                    <ul className="pb-2">
                        {BRANCHES.map((b) => (
                            <li
                                key={b.name}
                                className={`flex items-center gap-2 py-[3px] pl-7 pr-2 ${b.name === CURRENT_BRANCH ? "text-white" : ""}`}
                            >
                                <VscSourceControl size={13} className={b.name === CURRENT_BRANCH ? "text-primary" : "text-ide-muted"} />
                                <span className="shrink-0">{b.name}</span>
                                <span className="truncate text-[12.5px] text-ide-gutter">{b.note}</span>
                            </li>
                        ))}
                    </ul>
                </Section>
            </div>
        </div>
    );
}

/* ---------- Resource Manager: the launcher icons in the project ---------- */

const snake = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export function ResourcePanel({ onHide, onOpen }: { onHide: () => void; onOpen: (fileId: string) => void }) {
    const withIcons = projects.filter((p) => p.icon);
    const tile = "flex flex-col items-center gap-1.5 rounded-md p-2 text-center hover:bg-ide-hover";
    return (
        <div className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text">
            <Header title="Resource Manager" onHide={onHide} />
            <div className="min-h-0 flex-1 overflow-y-auto pb-4">
                <Section title="Mipmap">
                    <div className="grid grid-cols-3 gap-1 px-2 pb-2">
                        <button type="button" className={tile} onClick={() => onOpen("about")} title="ic_launcher: opens About.kt">
                            <Logo className="h-12 w-12" />
                            <span className="w-full truncate font-mono text-[11.5px] text-ide-muted">ic_launcher</span>
                        </button>
                    </div>
                </Section>
                <Section title="Drawable">
                    <div className="grid grid-cols-3 gap-1 px-2 pb-2">
                        {withIcons.map((p) => (
                            <button key={p.name} type="button" className={tile} onClick={() => onOpen(`project-${pascal(p.name)}`)} title={`${p.name}: opens ${pascal(p.name)}.kt`}>
                                <AppIcon name={p.name} icon={p.icon} size="md" />
                                <span className="w-full truncate font-mono text-[11.5px] text-ide-muted">ic_{snake(p.name)}</span>
                            </button>
                        ))}
                    </div>
                </Section>
            </div>
        </div>
    );
}

/* ---------- Gradle: one module per app the emulator can run ---------- */

export function GradlePanel({ onHide, onBuild, onRun, building }: { onHide: () => void; onBuild: (app: RunApp) => void; onRun: (app: RunApp) => void; building: boolean }) {
    const task = "flex w-full items-center gap-2 py-[3px] pl-12 pr-2 text-left hover:bg-ide-hover disabled:opacity-50";
    return (
        <div className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text">
            <Header title="Gradle" onHide={onHide} />
            <div className="min-h-0 flex-1 overflow-y-auto pb-4">
                {APPS.map((app) => (
                    <Section key={app.id} title={`:${app.module}`} plain>
                        <div className="flex items-center gap-2 py-[3px] pl-7 pr-2 text-ide-muted">
                            <FiChevronDown size={12} /> Tasks
                        </div>
                        <button type="button" disabled={building} className={task} onClick={() => onBuild(app)} title={`Build ${app.name}`}>
                            <FiTool size={12} className="text-ide-muted" /> assembleDebug
                        </button>
                        <button type="button" disabled={building} className={task} onClick={() => onRun(app)} title={`Install and run ${app.name} on the emulator`}>
                            <FiPlay size={12} className="text-ide-run" /> installDebug
                        </button>
                    </Section>
                ))}
            </div>
        </div>
    );
}

/* ---------- Device Manager: the emulator profiles ---------- */

export function DeviceManagerPanel({ onHide, device, onChange }: { onHide: () => void; device: Device; onChange: (device: Device) => void }) {
    return (
        <div className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text">
            <Header title="Device Manager" onHide={onHide} />
            <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-4">
                {DEVICES.map((d) => {
                    const Icon = d.icon;
                    const running = d.id === device.id;
                    return (
                        <li key={d.id}>
                            <button type="button" onClick={() => onChange(d)} className={`flex w-full items-center gap-3 rounded-md px-2 py-2 text-left ${running ? "bg-ide-selected/60" : "hover:bg-ide-hover"}`}>
                                <Icon size={22} className={running ? "text-primary" : "text-ide-muted"} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-white">{d.name}</span>
                                    <span className="block truncate text-[12.5px] text-ide-muted">
                                        API {d.api} · {d.description}
                                    </span>
                                </span>
                                {running ? (
                                    <span className="inline-flex items-center gap-1 text-[12px] text-ide-run">
                                        <span className="h-1.5 w-1.5 rounded-full bg-ide-run" /> Running
                                    </span>
                                ) : (
                                    <FiPlay size={13} className="text-ide-muted" aria-label="Start" />
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
