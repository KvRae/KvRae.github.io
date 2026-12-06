import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { MdCheck } from "react-icons/md";
import { type Device, DEVICES, deviceLabel } from "../devices.ts";

interface DeviceMenuProps {
    device: Device;
    onChange: (device: Device) => void;
    /** "toolbar": full label in the top bar; "chip": compact, opens upward (Logcat) */
    variant?: "toolbar" | "chip";
}

/** Device picker: switches the preview between phone, foldable and tablet frames. */
export default function DeviceMenu({ device, onChange, variant = "toolbar" }: DeviceMenuProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const Icon = device.icon;

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onDown);
        // Focus the current device so arrow keys work right away
        itemRefs.current[DEVICES.indexOf(device)]?.focus();
        return () => document.removeEventListener("pointerdown", onDown);
    }, [open, device]);

    const choose = (d: Device) => {
        onChange(d);
        setOpen(false);
    };

    const onMenuKey = (e: KeyboardEvent) => {
        const index = itemRefs.current.findIndex((el) => el === document.activeElement);
        if (e.key === "Escape") {
            setOpen(false);
            rootRef.current?.querySelector<HTMLButtonElement>("[aria-haspopup]")?.focus();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next = (index + (e.key === "ArrowDown" ? 1 : -1) + DEVICES.length) % DEVICES.length;
            itemRefs.current[next]?.focus();
        }
    };

    const chip = variant === "chip";

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                title="Choose the preview device"
                data-tour={chip ? undefined : "device"}
                className={
                    chip
                        ? `inline-flex items-center gap-1 rounded border px-2 py-0.5 ${open ? "border-primary text-ide-text" : "border-ide-border hover:bg-ide-hover"}`
                        : `inline-flex items-center gap-1.5 rounded px-2 py-1 ${open ? "bg-ide-hover text-ide-text" : "text-ide-muted hover:bg-ide-hover hover:text-ide-text"}`
                }
            >
                <Icon size={chip ? 12 : 15} /> {deviceLabel(device)} <FiChevronDown size={chip ? 11 : 13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="Devices"
                    onKeyDown={onMenuKey}
                    className={`device-menu absolute z-50 w-72 overflow-hidden whitespace-normal rounded-lg border border-ide-border bg-ide-panel py-1 text-[14px] text-ide-text shadow-2xl ${
                        chip ? "bottom-full left-0 mb-1 origin-bottom-left" : "right-0 top-full mt-1 origin-top-right"
                    }`}
                >
                    <p className="px-3 pb-1 pt-1.5 text-[12.5px] font-medium uppercase tracking-wider text-ide-muted">Available devices</p>
                    {DEVICES.map((d, i) => {
                        const active = d.id === device.id;
                        const ItemIcon = d.icon;
                        return (
                            <button
                                key={d.id}
                                ref={(el) => {
                                    itemRefs.current[i] = el;
                                }}
                                type="button"
                                role="menuitemradio"
                                aria-checked={active}
                                onClick={() => choose(d)}
                                className={`flex w-full items-center gap-3 px-3 py-2 text-left outline-none hover:bg-ide-hover focus-visible:bg-ide-selected ${active ? "text-white" : ""}`}
                            >
                                <ItemIcon size={18} className={active ? "text-primary" : "text-ide-muted"} />
                                <span className="min-w-0 flex-1">
                                    <span className="block">{deviceLabel(d)}</span>
                                    <span className="block text-[12.5px] text-ide-muted">{d.description}</span>
                                </span>
                                {active ? (
                                    <span className="inline-flex shrink-0 items-center gap-1 self-center whitespace-nowrap text-[12.5px] text-ide-run">
                                        <span className="h-1.5 w-1.5 rounded-full bg-ide-run" /> Running
                                    </span>
                                ) : (
                                    <MdCheck size={16} className="invisible" />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
