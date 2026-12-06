import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { MdCheck } from "react-icons/md";
import { Logo } from "../../components/ui.tsx";
import { asset } from "../../utils/content.ts";
import { APP_BY_ID, type AppId, APPS, type RunApp } from "../apps.ts";

export function AppIconSmall({ id, className = "h-4 w-4" }: { id: AppId; className?: string }) {
    const icon = APP_BY_ID[id].icon;
    return icon ? <img src={asset(icon)} alt="" className={`${className} rounded-[4px]`} /> : <Logo className={className} />;
}

interface RunConfigMenuProps {
    app: RunApp;
    /** Picking an app runs it on the emulator */
    onChange: (app: RunApp) => void;
    disabled?: boolean;
}

/** Run-configuration picker next to Run: chooses which app the emulator builds and launches. */
export default function RunConfigMenu({ app, onChange, disabled }: RunConfigMenuProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onDown);
        itemRefs.current[APPS.indexOf(app)]?.focus();
        return () => document.removeEventListener("pointerdown", onDown);
    }, [open, app]);

    const onMenuKey = (e: KeyboardEvent) => {
        const index = itemRefs.current.findIndex((el) => el === document.activeElement);
        if (e.key === "Escape") {
            setOpen(false);
            rootRef.current?.querySelector<HTMLButtonElement>("[aria-haspopup]")?.focus();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            itemRefs.current[(index + (e.key === "ArrowDown" ? 1 : -1) + APPS.length) % APPS.length]?.focus();
        }
    };

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                disabled={disabled}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`Run configuration: ${app.name}`}
                title="Choose the app to run"
                data-tour="run-config"
                className={`inline-flex items-center gap-1.5 rounded px-2 py-1 disabled:opacity-50 ${open ? "bg-ide-hover text-ide-text" : "text-ide-text hover:bg-ide-hover"}`}
            >
                <AppIconSmall id={app.id} />
                <span className="hidden font-mono text-[13px] md:inline">{app.name}</span>
                <FiChevronDown size={13} className={`text-ide-muted transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="Run configurations"
                    onKeyDown={onMenuKey}
                    className="device-menu fixed inset-x-2 top-12 z-50 origin-top sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1 sm:w-80 sm:origin-top-right overflow-hidden whitespace-normal rounded-lg border border-ide-border bg-ide-panel py-1 text-[14px] text-ide-text shadow-2xl"
                >
                    <p className="px-3 pb-1 pt-1.5 text-[12.5px] font-medium uppercase tracking-wider text-ide-muted">Run configurations</p>
                    {APPS.map((a, i) => {
                        const active = a.id === app.id;
                        return (
                            <button
                                key={a.id}
                                ref={(el) => {
                                    itemRefs.current[i] = el;
                                }}
                                type="button"
                                role="menuitemradio"
                                aria-checked={active}
                                onClick={() => {
                                    setOpen(false);
                                    onChange(a);
                                }}
                                className={`flex w-full items-center gap-3 px-3 py-2 text-left outline-none hover:bg-ide-hover focus-visible:bg-ide-selected ${active ? "text-white" : ""}`}
                            >
                                <AppIconSmall id={a.id} className="h-5 w-5" />
                                <span className="min-w-0 flex-1">
                                    <span className="block font-mono text-[13px]">{a.name}</span>
                                    <span className="block text-[12.5px] text-ide-muted">{a.description}</span>
                                </span>
                                {/* Fixed-width trailing column, so the marker never overlaps the text */}
                                <span className="grid w-5 shrink-0 place-items-center" title={active ? "Selected" : undefined}>
                                    {active && <MdCheck size={18} className="text-ide-run" />}
                                </span>
                            </button>
                        );
                    })}
                    <p className="border-t border-ide-border px-3 pb-1 pt-2 text-[12.5px] text-ide-muted">Picking an app builds it and runs it on the emulator.</p>
                </div>
            )}
        </div>
    );
}
