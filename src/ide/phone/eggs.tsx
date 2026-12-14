import { type CSSProperties, type PointerEvent, type ReactNode, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
    MdAirplanemodeActive,
    MdBuild,
    MdCheck,
    MdCloudOff,
    MdCoffee,
    MdDarkMode,
    MdDeveloperMode,
    MdDoNotDisturbOn,
    MdGridOn,
    MdHourglassTop,
    MdLayers,
    MdSlowMotionVideo,
    MdSync,
    MdTouchApp,
    MdVisibility,
    MdWarningAmber,
    MdWifi,
    MdWifiOff,
} from "react-icons/md";
import { Logo } from "../../components/ui.tsx";
import { screenScale } from "../../utils/screenScale.ts";
import { spawnRipple } from "../../utils/ripple.ts";
import { type AnimScale, DEV_OFF, NOTIFICATIONS, type PhoneNotification, type QuickSettings, reducedMotion, type ShortcutMenu } from "./eggs.ts";
import { LeadingIcon, ListGroup, Screen, SectionHeader } from "./m3.tsx";
import { usePhone } from "./nav.ts";
import { ShapeIcon } from "./shapes.tsx";
import type { ShapeName } from "../../utils/shapes.ts";
import type { Tone } from "./tones.ts";

/* The phone's easter eggs: Developer options, notification shade, "isn't responding" dialog, shortcuts, toast. */

const at = (i: number) => ({ "--i": i }) as CSSProperties;

/* ---------- Toast ---------- */

/** Android-style toast: a small pill above the navigation bar */
export function Toast({ message }: { message: string }) {
    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-[49] flex justify-center px-6 expanded:bottom-12" role="status" aria-live="polite">
            <p className="egg-phone-toast m3-body-sm flex items-center gap-2 rounded-full bg-inverse-surface py-2 pl-2 pr-3.5 text-inverse-on-surface shadow-lg">
                <Logo className="h-4 w-4 shrink-0" />
                {message}
            </p>
        </div>
    );
}

/* ---------- Developer options ---------- */

/** M3 switch (visual only: the whole row is the role="switch" button) */
function SwitchTrack({ on }: { on: boolean }) {
    return (
        <span className={`relative inline-flex h-7 w-[46px] shrink-0 items-center rounded-full border-2 transition-colors duration-200 ${on ? "border-primary bg-primary" : "border-outline bg-surface-container-highest"}`}>
            <span
                className={`grid place-items-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    on ? "ml-[20px] h-5 w-5 bg-on-primary text-primary" : "ml-[5px] h-3.5 w-3.5 bg-outline"
                }`}
            >
                {on && <MdCheck size={13} />}
            </span>
        </span>
    );
}

interface SwitchRowProps {
    icon: IconType;
    shape: ShapeName;
    tone: Tone;
    label: string;
    supporting: string;
    on: boolean;
    onToggle: () => void;
}

function SwitchRow({ icon, shape, tone, label, supporting, on, onToggle }: SwitchRowProps) {
    return (
        <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="m3-state flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left">
            <LeadingIcon icon={icon} shape={shape} tone={tone} />
            <span className="min-w-0 flex-1">
                <span className="m3-body-lg block text-on-surface">{label}</span>
                <span className="m3-body-md block text-on-surface-variant">{supporting}</span>
            </span>
            <SwitchTrack on={on} />
        </button>
    );
}

const SCALES: AnimScale[] = [1, 5, 10];

/** Pushed screen with switches that really change the emulator (wired in PhoneShell) */
export function DeveloperOptionsScreen({ onBack }: { onBack: () => void }) {
    const { dev, setDev, toast } = usePhone();
    const flip = (key: "bounds" | "taps" | "dontKeep" | "strict") => setDev({ [key]: !dev[key] });

    return (
        <Screen title="Developer options" variant="small" onBack={onBack}>
            <div className="m3x-pop mx-3 mt-1 flex items-center gap-3 rounded-[28px] bg-primary-container p-4 text-on-primary-container">
                <ShapeIcon icon={MdDeveloperMode} shape="cookie9" tone="tertiary" size={44} />
                <p className="m3-body-md">These really change this phone. Nothing here can break the portfolio. Probably.</p>
            </div>

            <ListGroup className="mt-3">
                <li className="m3x-item" style={at(0)}>
                    <SwitchRow
                        icon={MdDeveloperMode}
                        shape="sunny"
                        tone="primary"
                        label="Use developer options"
                        supporting="Turn off to hide this screen again"
                        on
                        onToggle={() => {
                            setDev(DEV_OFF);
                            onBack();
                            toast("Developer options are off. 7 taps bring them back.");
                        }}
                    />
                </li>
            </ListGroup>

            <SectionHeader>Drawing</SectionHeader>
            <ListGroup>
                <li className="m3x-item" style={at(1)}>
                    <SwitchRow icon={MdGridOn} shape="squircle" tone="secondary" label="Show layout bounds" supporting="Outline every box. An X-ray for layouts." on={dev.bounds} onToggle={() => flip("bounds")} />
                </li>
            </ListGroup>

            <SectionHeader>Input</SectionHeader>
            <ListGroup>
                <li className="m3x-item" style={at(2)}>
                    <SwitchRow icon={MdTouchApp} shape="flower" tone="tertiary" label="Show taps" supporting="A dot where you touch. Great for demos." on={dev.taps} onToggle={() => flip("taps")} />
                </li>
            </ListGroup>

            <SectionHeader>Animation</SectionHeader>
            <ListGroup>
                <li className="m3x-item px-4 py-3" style={at(3)}>
                    <div className="flex items-center gap-3">
                        <LeadingIcon icon={MdSlowMotionVideo} shape="cookie4" tone="primary" />
                        <span className="min-w-0 flex-1">
                            <span className="m3-body-lg block text-on-surface">Animator duration scale</span>
                            <span className="m3-body-md block text-on-surface-variant">Slows every animation on this phone</span>
                        </span>
                    </div>
                    {/* Segmented button */}
                    <div className="mt-3 flex h-10 overflow-hidden rounded-full border border-outline" role="radiogroup" aria-label="Animator duration scale">
                        {SCALES.map((s, i) => {
                            const selected = dev.animScale === s;
                            return (
                                <button
                                    key={s}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setDev({ animScale: s })}
                                    className={`m3-state m3-label-lg flex flex-1 items-center justify-center gap-1 transition-colors ${i > 0 ? "border-l border-outline" : ""} ${
                                        selected ? "bg-secondary-container text-on-secondary-container" : "text-on-surface"
                                    }`}
                                >
                                    {selected && <MdCheck size={15} className="m3x-pop" />}
                                    {s}×
                                </button>
                            );
                        })}
                    </div>
                </li>
            </ListGroup>

            <SectionHeader>Apps</SectionHeader>
            <ListGroup>
                <li className="m3x-item" style={at(4)}>
                    <SwitchRow icon={MdLayers} shape="cookie9" tone="secondary" label="Don't keep activities" supporting="Destroy each screen as soon as you leave it" on={dev.dontKeep} onToggle={() => flip("dontKeep")} />
                </li>
            </ListGroup>

            <SectionHeader>Monitoring</SectionHeader>
            <ListGroup>
                <li className="m3x-item" style={at(5)}>
                    <SwitchRow icon={MdWarningAmber} shape="sunny" tone="tertiary" label="Strict mode" supporting="Flash the screen when the app does something slow" on={dev.strict} onToggle={() => flip("strict")} />
                </li>
            </ListGroup>
        </Screen>
    );
}

/* ---------- Offline banner (Airplane mode) ---------- */

export function OfflineBanner() {
    return (
        <div className="egg-phone-offline m3-label-md flex shrink-0 items-center gap-2 bg-tertiary-container px-4 py-2 text-on-tertiary-container" role="status">
            <MdCloudOff size={15} className="shrink-0" />
            <span>You're offline. This portfolio works offline anyway ✓</span>
        </div>
    );
}

/* ---------- Notification shade ---------- */

const NOTE_ICONS: Record<string, [IconType, ShapeName, Tone]> = {
    Build: [MdBuild, "cookie9", "primary"],
    Profile: [MdVisibility, "flower", "tertiary"],
    Gradle: [MdSync, "sunny", "secondary"],
    Coffee: [MdCoffee, "cookie4", "primary"],
};

// Dismissed notifications stay dismissed while the page is open
let shadeNotes = NOTIFICATIONS;

function NotificationCard({ note, index, leaving, onDismiss }: { note: PhoneNotification; index: number; leaving: boolean; onDismiss: (id: string) => void }) {
    const [dx, setDx] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [gone, setGone] = useState<-1 | 1 | null>(null);
    const start = useRef<{ x: number; scale: number } | null>(null);
    const [icon, shape, tone] = NOTE_ICONS[note.app] ?? [MdBuild, "cookie9", "secondary"];
    const out = gone ?? (leaving ? 1 : null);

    const dismiss = (dir: -1 | 1) => {
        setGone(dir);
        if (reducedMotion()) onDismiss(note.id);
    };

    return (
        <li
            data-swipe
            className="egg-phone-note touch-pan-y select-none rounded-[20px] bg-surface-container-highest p-3"
            style={{
                transform: out ? `translateX(${out * 115}%)` : `translateX(${dx}px)`,
                opacity: out ? 0 : 1 - Math.min(Math.abs(dx) / 260, 0.6),
                transition: dragging ? "none" : undefined,
                transitionDelay: leaving && !gone ? `${index * 45}ms` : undefined,
            }}
            onTransitionEnd={(e) => e.target === e.currentTarget && out && e.propertyName === "transform" && onDismiss(note.id)}
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = { x: e.clientX, scale: screenScale(e.currentTarget) };
            }}
            onPointerMove={(e) => {
                if (!start.current) return;
                const d = (e.clientX - start.current.x) / start.current.scale;
                if (!dragging && Math.abs(d) < 6) return;
                setDragging(true);
                setDx(d);
            }}
            onPointerUp={(e) => {
                if (!start.current) return;
                start.current = null;
                setDragging(false);
                if (Math.abs(dx) > e.currentTarget.offsetWidth * 0.35) dismiss(dx < 0 ? -1 : 1);
                else setDx(0);
            }}
            onPointerCancel={() => {
                start.current = null;
                setDragging(false);
                setDx(0);
            }}
        >
            <div className="flex items-start gap-2.5">
                <ShapeIcon icon={icon} shape={shape} tone={tone} size={34} />
                <div className="min-w-0 flex-1">
                    <p className="m3-label-sm text-on-surface-variant">
                        {note.app} · {note.time}
                    </p>
                    <p className="m3-title-sm font-bold leading-tight text-on-surface">{note.title}</p>
                    <p className="m3-body-sm mt-0.5 text-on-surface-variant">{note.text}</p>
                </div>
            </div>
        </li>
    );
}

interface TileProps {
    icon: IconType;
    label: string;
    state: string;
    on: boolean;
    onClick: () => void;
    i: number;
}

function Tile({ icon: Icon, label, state, on, onClick, i }: TileProps) {
    return (
        <button
            type="button"
            aria-pressed={on}
            onClick={onClick}
            className={`m3-state m3x-press m3x-item flex h-14 min-w-0 items-center gap-2 px-3 text-left transition-[border-radius,background-color] duration-300 ${
                on ? "rounded-full bg-primary text-on-primary" : "rounded-[18px] bg-surface-container-highest text-on-surface"
            }`}
            style={at(i)}
        >
            <Icon size={20} className="shrink-0" />
            <span className="min-w-0">
                <span className="m3-label-lg block truncate font-semibold">{label}</span>
                <span className={`m3-label-sm block truncate ${on ? "opacity-80" : "text-on-surface-variant"}`}>{state}</span>
            </span>
        </button>
    );
}

interface ShadeProps {
    open: boolean;
    /** How far the shade is pulled down from the status bar (phone px), while dragging it open */
    pull: number | null;
    onClose: () => void;
    qs: QuickSettings;
    setQs: (patch: Partial<QuickSettings>) => void;
}

/** Pull-down shade: quick-settings tiles and a few notifications. Drag up, tap outside or tap the handle to close. */
export function NotificationShade({ open, pull, onClose, qs, setQs }: ShadeProps) {
    const { theme, toggleTheme } = usePhone();
    const [notes, setNotes] = useState(shadeNotes);
    const [clearing, setClearing] = useState(false);
    const [lift, setLift] = useState<number | null>(null);
    const start = useRef<{ y: number; scale: number } | null>(null);

    const visible = open || pull !== null;
    const remove = (id: string) => {
        shadeNotes = shadeNotes.filter((n) => n.id !== id);
        setNotes(shadeNotes);
        if (!shadeNotes.length) setClearing(false);
    };
    const clearAll = () => {
        if (reducedMotion()) {
            shadeNotes = [];
            setNotes([]);
        } else setClearing(true);
    };

    const now = new Date();
    const time = now.toLocaleTimeString("en-US", { timeZone: "Africa/Tunis", hour12: false, hour: "2-digit", minute: "2-digit" });
    const date = now.toLocaleDateString("en-US", { timeZone: "Africa/Tunis", weekday: "short", month: "short", day: "numeric" });

    const transform = open ? `translateY(${Math.min(lift ?? 0, 0)}px)` : pull !== null ? `translateY(min(0px, calc(-100% + ${pull}px)))` : "translateY(calc(-100% - 16px))";
    const dragging = pull !== null || lift !== null;

    // Dragging up from anywhere but a button or a notification closes it
    const onPanelDown = (e: PointerEvent<HTMLDivElement>) => {
        spawnRipple(e);
        if (e.button !== 0 || (e.target as Element).closest("button, [data-swipe]")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { y: e.clientY, scale: screenScale(e.currentTarget) };
    };
    const onPanelMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!start.current) return;
        setLift((e.clientY - start.current.y) / start.current.scale);
    };
    const onPanelUp = () => {
        if (!start.current) return;
        start.current = null;
        const moved = lift ?? 0;
        setLift(null);
        if (moved < -40) onClose();
    };

    return (
        <div className="absolute inset-0 z-[45]" data-egg-calm inert={!visible} style={{ pointerEvents: visible ? "auto" : "none" }} aria-hidden={!visible} onPointerDown={(e) => e.stopPropagation()}>
            {/* Scrim: tap outside to close */}
            <div
                className="egg-phone-scrim absolute inset-0 bg-surface-container-lowest/70"
                style={{ opacity: open ? 1 : pull !== null ? Math.min(pull / 220, 1) : 0, transition: dragging ? "none" : undefined }}
                onClick={onClose}
            />
            <div
                role="dialog"
                aria-label="Notifications and quick settings"
                className="egg-phone-shade absolute inset-x-0 top-0 flex max-h-full touch-none flex-col rounded-b-[28px] bg-surface-container px-3 pb-2 pt-3 shadow-[0_8px_24px_rgb(0_0_0/0.35)]"
                style={{ transform, transition: dragging ? "none" : undefined, visibility: visible ? "visible" : undefined }}
                onPointerDown={onPanelDown}
                onPointerMove={onPanelMove}
                onPointerUp={onPanelUp}
                onPointerCancel={onPanelUp}
            >
                <div className="flex items-end justify-between px-1">
                    <p className="m3x-headline text-[26px] leading-none">{time}</p>
                    <p className="m3-label-md text-on-surface-variant">{date}</p>
                </div>

                {/* Tablets split the shade like large-screen Android: quick settings left, notifications right (scrolling) */}
                <div className="flex min-h-0 flex-1 flex-col expanded:mt-3 expanded:flex-row expanded:gap-3">
                    <div className="mt-3 grid shrink-0 grid-cols-2 gap-2 compact:grid-cols-1 expanded:mt-0 expanded:w-[40%] expanded:grid-cols-1 expanded:self-start">
                        <Tile i={0} icon={qs.wifi && !qs.airplane ? MdWifi : MdWifiOff} label="Wi-Fi" state={qs.wifi && !qs.airplane ? "KvRae-5G" : "Off"} on={qs.wifi && !qs.airplane} onClick={() => setQs({ wifi: !(qs.wifi && !qs.airplane), airplane: false })} />
                        <Tile i={1} icon={MdAirplanemodeActive} label="Airplane mode" state={qs.airplane ? "On" : "Off"} on={qs.airplane} onClick={() => setQs({ airplane: !qs.airplane })} />
                        <Tile i={2} icon={MdDarkMode} label="Dark theme" state={theme === "dark" ? "On" : "Off"} on={theme === "dark"} onClick={toggleTheme} />
                        <Tile i={3} icon={MdDoNotDisturbOn} label="Do not disturb" state={qs.dnd ? "Shh" : "Off"} on={qs.dnd} onClick={() => setQs({ dnd: !qs.dnd })} />
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col">
                        <div className="mt-3 flex items-center justify-between px-1 expanded:mt-0 expanded:min-h-8">
                            <p className="m3x-label text-primary">Notifications</p>
                            {notes.length > 0 && (
                                <button type="button" onClick={clearAll} className="m3-state m3x-press m3-label-lg rounded-full bg-secondary-container px-3 py-1 text-on-secondary-container">
                                    Clear all
                                </button>
                            )}
                        </div>
                        {qs.dnd && notes.length > 0 ? (
                            <p className="m3-body-sm px-1 py-3 text-on-surface-variant">Do not disturb is on. {notes.length} notifications are waiting quietly.</p>
                        ) : notes.length > 0 ? (
                            <ul className="phone-scroll mt-2 min-h-0 space-y-1.5 overflow-y-auto overflow-x-hidden overscroll-contain">
                                {notes.map((note, i) => (
                                    <NotificationCard key={note.id} note={note} index={i} leaving={clearing} onDismiss={remove} />
                                ))}
                            </ul>
                        ) : (
                            <p className="m3-body-sm px-1 py-3 text-on-surface-variant">No notifications. Inbox zero, look at you.</p>
                        )}
                    </div>
                </div>

                {/* Handle: tap or drag up to close */}
                <button type="button" onClick={onClose} aria-label="Close" className="mx-auto mt-2 flex h-5 w-16 shrink-0 items-center justify-center">
                    <span className="h-1 w-8 rounded-full bg-on-surface-variant/50" />
                </button>
            </div>
        </div>
    );
}

/* ---------- "isn't responding" dialog ---------- */

export function AnrDialog({ onCloseApp, onWait }: { onCloseApp: () => void; onWait: () => void }) {
    return (
        <div className="absolute inset-0 z-[47] grid place-items-center p-6" data-egg-calm>
            <div className="egg-phone-fade absolute inset-0 bg-surface-container-lowest/70" />
            <div role="alertdialog" aria-labelledby="egg-anr-title" className="egg-phone-dialog relative w-full max-w-[280px] rounded-[28px] bg-surface-container-high p-5 text-on-surface shadow-xl">
                <ShapeIcon icon={MdHourglassTop} shape="cookie9" tone="tertiary" size={44} />
                <h2 id="egg-anr-title" className="m3x-title mt-3 text-[17px]">
                    KvRae isn't responding
                </h2>
                <p className="m3-body-md mt-2 text-on-surface-variant">That was a lot of taps at once. It's flattered, just needs a moment.</p>
                <div className="mt-5 flex justify-end gap-1">
                    <button type="button" onClick={onCloseApp} className="m3-state m3x-press m3-label-lg rounded-full px-3 py-2 text-primary">
                        Close app
                    </button>
                    <button type="button" onClick={onWait} className="m3-state m3x-press m3-label-lg rounded-full bg-primary px-4 py-2 text-on-primary">
                        Wait
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------- App shortcuts popup ---------- */

export interface ShortcutsAt {
    menu: ShortcutMenu;
    left: number;
    top?: number;
    bottom?: number;
}

export function ShortcutsPopup({ at: pos, onDismiss }: { at: ShortcutsAt; onDismiss: () => void }) {
    return (
        <div className="absolute inset-0 z-[46]" data-egg-calm>
            {/* Any press outside closes it */}
            <div className="absolute inset-0" onPointerDown={onDismiss} />
            <div
                role="menu"
                aria-label={`${pos.menu.title} shortcuts`}
                className={`egg-phone-popup absolute w-[190px] overflow-hidden rounded-[22px] bg-surface-container-high py-1.5 text-on-surface shadow-[0_8px_24px_rgb(0_0_0/0.4)] ${pos.bottom !== undefined ? "origin-bottom-left" : "origin-top-left"}`}
                style={{ left: pos.left, top: pos.top, bottom: pos.bottom }}
            >
                <p className="m3-label-sm truncate px-4 pb-1 pt-1 text-on-surface-variant">{pos.menu.title}</p>
                {pos.menu.items.map(({ icon: Icon, label, onClick }, i) => (
                    <button
                        key={label}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onDismiss();
                            onClick();
                        }}
                        className="m3-state m3x-item m3-body-lg flex h-11 w-full items-center gap-3 px-4 text-left"
                        style={at(i)}
                    >
                        <ShapeIcon icon={Icon} shape={(["cookie9", "flower", "sunny"] as ShapeName[])[i % 3]} tone={(["primary", "secondary", "tertiary"] as Tone[])[i % 3]} size={28} />
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** Strict mode's red flash around the screen edge */
export function StrictFlash({ flash }: { flash: number }): ReactNode {
    if (!flash) return null;
    return <span key={flash} className="egg-phone-strict pointer-events-none absolute inset-0 z-[44] rounded-[inherit]" aria-hidden />;
}
