import { type CSSProperties, type ReactNode, type UIEvent, useState } from "react";
import type { PhoneTab } from "./nav.ts";
import { MdArrowBack } from "react-icons/md";
import type { IconType } from "react-icons";
import type { ShapeName } from "../../utils/shapes.ts";
import { ShapeIcon } from "./shapes.tsx";
import type { Tone } from "./tones.ts";

/*
 * Material 3 Expressive building blocks for the phone app: emphasized type, shapes that morph on press, connected
 * button groups, segmented lists and spring motion (the m3x-* classes in index.css). Colors come from the phone's
 * scoped scheme (.m3-dark / .m3-light).
 */

/* ---------- Scaffold ---------- */

interface ScreenProps {
    title: string;
    /** "large" shows a big headline that collapses into the bar on scroll; "small" is a detail screen bar */
    variant?: "large" | "small" | "center";
    subtitle?: string;
    onBack?: () => void;
    actions?: ReactNode;
    fab?: { icon: IconType; label: string; onClick: () => void };
    snackbar?: ReactNode;
    /** Drawn behind the content (e.g. Home's wallpaper); the top app bar stays clear over it until the content scrolls */
    backdrop?: ReactNode;
    children: ReactNode;
}

/** Scaffold: top app bar (tints when content scrolls under it), scrolling content, optional extended FAB. */
export function Screen({ title, variant = "large", subtitle, onBack, actions, fab, snackbar, backdrop, children }: ScreenProps) {
    const [scrollTop, setScrollTop] = useState(0);
    const onScroll = (e: UIEvent<HTMLDivElement>) => setScrollTop(e.currentTarget.scrollTop);
    const scrolled = scrollTop > 2;
    const barTitleVisible = variant !== "large" || scrollTop > 40;

    return (
        <div className="relative flex h-full flex-col bg-surface text-on-surface">
            {backdrop}
            <div className="phone-scroll relative flex-1 overflow-y-auto overflow-x-hidden" onScroll={onScroll}>
                <header
                    className={`sticky top-0 z-20 flex h-12 items-center gap-1 px-1 transition-colors duration-200 ${
                        scrolled ? "bg-surface-container" : backdrop ? "bg-transparent" : "bg-surface"
                    }`}
                >
                    {onBack ? (
                        <IconButton icon={MdArrowBack} label="Back" onClick={onBack} />
                    ) : (
                        <span className="w-2" />
                    )}
                    <p
                        className={`m3x-title min-w-0 flex-1 truncate transition-opacity duration-200 ${variant === "center" ? "text-center" : ""} ${
                            barTitleVisible ? "opacity-100" : "opacity-0"
                        }`}
                    >
                        {title}
                    </p>
                    <div className="flex min-w-9 items-center justify-end">{actions}</div>
                </header>

                {variant === "large" && (
                    <div className="px-4 pb-4 pt-1">
                        <h2 className="m3x-display m3x-item">{title}</h2>
                        {subtitle && (
                            <p className="m3x-item m3-body-md mt-1 text-on-surface-variant" style={{ "--i": 1 } as CSSProperties}>
                                {subtitle}
                            </p>
                        )}
                    </div>
                )}

                <div className={fab ? "pb-20" : "pb-4"}>{children}</div>
            </div>

            {fab && <ExtendedFab {...fab} expanded={scrollTop < 60} />}
            {snackbar}
        </div>
    );
}

/* ---------- Buttons ---------- */

export function IconButton({ icon: Icon, label, onClick, href }: { icon: IconType; label: string; onClick?: () => void; href?: string }) {
    const cls = "m3-state m3x-press grid h-9 w-9 shrink-0 place-items-center rounded-full text-on-surface-variant";
    if (href) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={cls}>
                <Icon size={20} />
            </a>
        );
    }
    return (
        <button type="button" onClick={onClick} aria-label={label} title={label} className={cls}>
            <Icon size={20} />
        </button>
    );
}

type ButtonVariant = "filled" | "tonal" | "outlined" | "text";

const BUTTON_STYLES: Record<ButtonVariant, string> = {
    filled: "bg-primary text-on-primary",
    tonal: "bg-secondary-container text-on-secondary-container",
    outlined: "border border-outline text-primary",
    text: "text-primary",
};

interface ButtonProps {
    variant?: ButtonVariant;
    icon?: IconType;
    href?: string;
    onClick?: () => void;
    type?: "button" | "submit";
    disabled?: boolean;
    /** File name: makes a link download instead of navigate */
    download?: string;
    /** lg is the tall call-to-action size */
    size?: "md" | "lg";
    className?: string;
    children: ReactNode;
}

export function Button({ variant = "filled", icon: Icon, href, onClick, type = "button", disabled, download, size = "md", className = "", children }: ButtonProps) {
    const cls = `m3-state m3x-press inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap ${
        size === "lg" ? "h-12 text-[14px] font-semibold" : "m3-label-lg h-10"
    } ${Icon ? "pl-4 pr-5" : "px-5"} ${BUTTON_STYLES[variant]} disabled:opacity-40 ${className}`;
    const content = (
        <>
            {Icon && <Icon size={size === "lg" ? 19 : 17} className="shrink-0" />}
            {children}
        </>
    );
    if (href) {
        if (download) {
            return (
                <a href={href} download={download} className={cls}>
                    {content}
                </a>
            );
        }
        const external = !href.startsWith("mailto:");
        return (
            <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {content}
            </a>
        );
    }
    return (
        <button type={type} onClick={onClick} disabled={disabled} className={cls}>
            {content}
        </button>
    );
}

/** Connected button group: the buttons share a pill, and the pressed one widens */
export function ButtonGroup({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
    return (
        <div className={`m3x-group ${className}`} style={style}>
            {children}
        </div>
    );
}

export function ExtendedFab({ icon: Icon, label, onClick, expanded }: { icon: IconType; label: string; onClick: () => void; expanded: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="m3-state m3x-press m3x-fab-in absolute bottom-3 right-3 z-30 flex h-14 items-center rounded-[18px] bg-primary-container text-[13px] font-semibold text-on-primary-container shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
        >
            <span className="grid h-14 w-14 shrink-0 place-items-center">
                <Icon size={22} />
            </span>
            <span
                className={`overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
                    expanded ? "-ml-1.5 max-w-32 pr-4" : "max-w-0 pr-0"
                } compact:ml-0 compact:max-w-0 compact:pr-0`}
            >
                {label}
            </span>
        </button>
    );
}

/* ---------- Chips ---------- */

export function AssistChip({ children, icon: Icon }: { children: ReactNode; icon?: IconType }) {
    return (
        // One line normally; a long label ("Android Profiler (CPU, memory, network, energy)") wraps inside the border
        // instead of spilling out of a fixed-height chip
        <span className="m3-label-lg inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-[10px] border border-outline-variant px-2.5 py-1 text-on-surface">
            {Icon && <Icon size={14} className="shrink-0 text-primary" />}
            {children}
        </span>
    );
}

export function FilterChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`m3-state m3x-press m3-label-lg inline-flex h-8 shrink-0 items-center gap-1 rounded-[10px] px-3 transition-colors ${
                selected ? "bg-secondary-container text-on-secondary-container" : "border border-outline text-on-surface-variant"
            }`}
        >
            {selected && (
                <svg viewBox="0 0 24 24" className="m3x-pop -ml-1 h-3.5 w-3.5" fill="currentColor" aria-hidden>
                    <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                </svg>
            )}
            {children}
        </button>
    );
}

/* ---------- Lists, cards, dividers ---------- */

interface ListItemProps {
    leading?: ReactNode;
    overline?: ReactNode;
    headline: ReactNode;
    supporting?: ReactNode;
    trailing?: ReactNode;
    onClick?: () => void;
    href?: string;
}

export function ListItem({ leading, overline, headline, supporting, trailing, onClick, href }: ListItemProps) {
    const body = (
        <>
            {leading}
            <span className="min-w-0 flex-1">
                {overline && <span className="m3-label-sm block text-on-surface-variant">{overline}</span>}
                <span className="m3-body-lg block truncate text-on-surface">{headline}</span>
                {supporting && <span className="m3-body-md block text-on-surface-variant">{supporting}</span>}
            </span>
            {trailing && <span className="shrink-0 text-on-surface-variant">{trailing}</span>}
        </>
    );
    const cls = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left";
    if (href) {
        const external = !href.startsWith("mailto:");
        return (
            <a href={href} className={`m3-state ${cls}`} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {body}
            </a>
        );
    }
    if (onClick) {
        return (
            <button type="button" onClick={onClick} className={`m3-state ${cls}`}>
                {body}
            </button>
        );
    }
    return <div className={cls}>{body}</div>;
}

/** A list item's leading icon, on a tonal expressive shape */
export function LeadingIcon({ icon, shape = "cookie9", tone = "secondary" }: { icon: IconType; shape?: ShapeName; tone?: Tone }) {
    return <ShapeIcon icon={icon} shape={shape} tone={tone} size={40} />;
}

/** Segmented list: each item (an li) is its own tile, and the group has the large corners */
export function ListGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <ul className={`m3x-list mx-3 ${className}`}>{children}</ul>;
}

export function Card({ variant = "filled", className = "", style, children }: { variant?: "filled" | "elevated" | "outlined"; className?: string; style?: CSSProperties; children: ReactNode }) {
    const styles = {
        filled: "bg-surface-container-highest",
        elevated: "bg-surface-container-low shadow-[0_1px_3px_rgba(0,0,0,0.3),0_1px_2px_rgba(0,0,0,0.2)]",
        outlined: "border border-outline-variant bg-surface",
    };
    return (
        <div className={`rounded-[22px] ${styles[variant]} ${className}`} style={style}>
            {children}
        </div>
    );
}

export const Divider = ({ inset = false }: { inset?: boolean }) => <hr className={`border-outline-variant ${inset ? "ml-16 mr-4" : "mx-4"}`} />;

export function SectionHeader({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return (
        <div className="flex items-center justify-between px-4 pb-2 pt-5">
            <h3 className="m3x-label text-primary">{children}</h3>
            {action}
        </div>
    );
}

/* ---------- Inputs and feedback ---------- */

interface TextFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
    multiline?: boolean;
    /** Must match the container color, so the floating label cuts the outline cleanly */
    labelClassName?: string;
}

/** Outlined text field with a floating label */
export function OutlinedTextField({ label, value, onChange, type = "text", multiline = false, labelClassName = "bg-surface" }: TextFieldProps) {
    const field =
        "peer m3-body-lg block w-full rounded border border-outline bg-transparent px-3 text-on-surface outline-none transition-colors placeholder:text-transparent focus:border-2 focus:border-primary focus:px-[11px]";
    return (
        <label className="relative block">
            {multiline ? (
                <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder=" " rows={4} className={`${field} resize-none py-3 focus:py-[11px]`} />
            ) : (
                <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder=" " className={`${field} h-12 focus:h-12`} />
            )}
            <span
                className={`m3-body-sm pointer-events-none absolute left-2 top-0 -translate-y-1/2 ${labelClassName} px-1 text-on-surface-variant transition-all duration-150 peer-focus:top-0 peer-focus:text-[11px] peer-focus:text-primary peer-placeholder-shown:text-[14px] ${
                    multiline ? "peer-placeholder-shown:top-6" : "peer-placeholder-shown:top-1/2"
                }`}
            >
                {label}
            </span>
        </label>
    );
}

export function Snackbar({ message, onDismiss }: { message: string; onDismiss: () => void }) {
    return (
        <div role="status" className="m3-snackbar absolute inset-x-3 bottom-3 z-40 mx-auto flex items-center expanded:max-w-[420px] gap-2 rounded-[14px] bg-inverse-surface py-1 pl-4 pr-1 text-inverse-on-surface shadow-lg">
            <p className="m3-body-md flex-1 py-2">{message}</p>
            <button type="button" onClick={onDismiss} className="m3-state m3-label-lg rounded-full px-3 py-2 text-inverse-primary">
                OK
            </button>
        </div>
    );
}

/* ---------- Navigation bar ---------- */

export interface NavItem<T extends string = PhoneTab> {
    tab: T;
    label: string;
    icon: IconType;
    activeIcon: IconType;
}

export function NavigationBar<T extends string = PhoneTab>({ items, active, onSelect }: { items: NavItem<T>[]; active: T; onSelect: (tab: T) => void }) {
    return (
        <nav className="flex h-[64px] shrink-0 bg-surface-container" aria-label="App navigation">
            {items.map(({ tab, label, icon: Icon, activeIcon: ActiveIcon }) => {
                const selected = tab === active;
                return (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => onSelect(tab)}
                        aria-current={selected ? "page" : undefined}
                        className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-1"
                    >
                        <span className="m3-state relative grid h-8 w-14 compact:w-11 place-items-center rounded-full text-on-surface-variant">
                            {selected && <span className="m3x-pill absolute inset-0 rounded-full bg-secondary-container" />}
                            {selected ? <ActiveIcon size={20} className="m3x-pop relative text-on-secondary-container" /> : <Icon size={20} className="relative" />}
                        </span>
                        <span className={`m3-label-sm max-w-full truncate px-0.5 compact:tracking-normal ${selected ? "font-bold text-on-surface" : "text-on-surface-variant"}`}>{label}</span>
                    </button>
                );
            })}
        </nav>
    );
}

/** Navigation rail: the wide-screen (foldable/tablet) counterpart of the navigation bar */
export function NavigationRail<T extends string = PhoneTab>({ items, active, onSelect }: { items: NavItem<T>[]; active: T; onSelect: (tab: T) => void }) {
    return (
        <nav className="flex w-[72px] shrink-0 flex-col items-center gap-2 bg-surface pt-4" aria-label="App navigation">
            {items.map(({ tab, label, icon: Icon, activeIcon: ActiveIcon }) => {
                const selected = tab === active;
                return (
                    <button key={tab} type="button" onClick={() => onSelect(tab)} aria-current={selected ? "page" : undefined} className="flex w-full flex-col items-center gap-1">
                        <span className="m3-state relative grid h-8 w-14 place-items-center rounded-full text-on-surface-variant">
                            {selected && <span className="m3x-pill absolute inset-0 rounded-full bg-secondary-container" />}
                            {selected ? <ActiveIcon size={20} className="m3x-pop relative text-on-secondary-container" /> : <Icon size={20} className="relative" />}
                        </span>
                        <span className={`m3-label-sm ${selected ? "font-bold text-on-surface" : "text-on-surface-variant"}`}>{label}</span>
                    </button>
                );
            })}
        </nav>
    );
}
