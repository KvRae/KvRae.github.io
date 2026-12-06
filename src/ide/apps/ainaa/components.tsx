import { type ReactNode, useState } from "react";
import { CloseIcon } from "./icons.tsx";

/*
 * Shared pieces from ui/common. Sizes are the Compose dp values × about 0.65; the type scale
 * (Type.kt, El Messiri) is kept a little larger so the Arabic stays readable on the small screen:
 * headlineMedium 16px, titleLarge 13px, titleMedium 12px, titleSmall 11px, body 12/11/10px, labelSmall 9px.
 */

/** CustomOutlinedButton: OutlinedButton, 4% corners, bodySmall */
export function OutlinedBtn({ children, onClick, className = "" }: { children: ReactNode; onClick?: () => void; className?: string }) {
    return (
        <button type="button" onClick={onClick} className={`m3-state shrink-0 rounded-[3px] border border-outline-variant px-3 py-1.5 text-[10px] font-medium text-primary ${className}`}>
            {children}
        </button>
    );
}

/** CustomFilledButton: 46dp tall, 4dp corners; looks disabled (inverseSurface) but stays clickable */
export function FilledBtn({ children, onClick, enabled = true, disabled = false, icon, className = "" }: { children: ReactNode; onClick?: () => void; enabled?: boolean; disabled?: boolean; icon?: ReactNode; className?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`m3-state flex h-[30px] w-full items-center justify-center gap-1 rounded-[3px] text-[11px] font-semibold text-on-primary transition-colors duration-300 disabled:opacity-60 ${enabled ? "bg-primary" : "bg-inverse-surface"} ${className}`}
        >
            {children}
            {icon}
        </button>
    );
}

/** M3 Button (pill), as used in the dialogs */
export function PillBtn({ children, onClick, tone = "filled", disabled = false }: { children: ReactNode; onClick?: () => void; tone?: "filled" | "outlined" | "text" | "tertiary"; disabled?: boolean }) {
    const tones = {
        filled: "bg-primary text-on-primary",
        outlined: "border border-outline-variant text-primary",
        text: "text-primary",
        tertiary: "bg-tertiary text-on-tertiary",
    };
    return (
        <button type="button" onClick={onClick} disabled={disabled} className={`m3-state rounded-full px-3.5 py-[7px] text-[11px] font-medium transition-opacity disabled:opacity-40 ${tones[tone]}`}>
            {children}
        </button>
    );
}

/** TwoColorText: plain text followed by a bold, underlined primary action */
export function TwoColorText({ black, red, onClick, className = "" }: { black: string; red?: string; onClick?: () => void; className?: string }) {
    return (
        <button type="button" onClick={onClick} className={`text-start text-[11px] leading-relaxed text-on-surface ${className}`}>
            {black}{" "}
            {red && <span className="font-bold text-primary underline underline-offset-2">{red}</span>}
        </button>
    );
}

/** M3 RadioButton */
export function Radio({ checked }: { checked: boolean }) {
    return (
        <span className={`grid h-[13px] w-[13px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${checked ? "border-primary" : "border-on-surface-variant"}`}>
            <span className={`h-[6px] w-[6px] rounded-full bg-primary transition-transform duration-200 ${checked ? "scale-100" : "scale-0"}`} />
        </span>
    );
}

/** M3 Checkbox, checked and unchecked colors both primary */
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-2 py-1">
            <span className={`grid h-[13px] w-[13px] place-items-center rounded-[2px] border-[1.5px] border-primary transition-colors ${checked ? "bg-primary" : ""}`}>
                {checked && (
                    <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 text-on-primary" fill="none" stroke="currentColor" strokeWidth="3.5">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                )}
            </span>
            <span className="text-[12px] text-primary">{label}</span>
        </button>
    );
}

/** OutlinedTextField with a floating label (LabelledTextField) */
export function TextField({ label, placeholder, value, onChange, error = false, multiline = false, type = "text", className = "" }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; error?: boolean; multiline?: boolean; type?: string; className?: string }) {
    const [focused, setFocused] = useState(false);
    const floated = focused || value !== "";
    const border = error ? "border-error" : focused ? "border-primary border-2" : "border-on-surface-variant/50";
    const common = {
        value,
        placeholder: floated ? placeholder : "",
        onFocus: () => setFocused(true),
        onBlur: () => setFocused(false),
        dir: "auto" as const,
        className: "w-full resize-none bg-transparent px-2.5 text-[11px] text-on-surface outline-none placeholder:text-[10px] placeholder:text-on-surface-variant/50",
    };
    return (
        <label className={`relative block rounded-[4px] border ${border} ${className}`}>
            <span className={`pointer-events-none absolute start-2 bg-surface px-1 transition-all duration-150 ${floated ? "-top-[7px] text-[9px]" : "top-[9px] text-[11px]"} ${error ? "text-error" : focused ? "text-primary" : "text-on-surface-variant"}`}>{label}</span>
            {multiline ? (
                <textarea {...common} rows={4} onChange={(e) => onChange(e.target.value)} className={`${common.className} block h-[65px] py-2.5`} />
            ) : (
                <input {...common} type={type} onChange={(e) => onChange(e.target.value)} className={`${common.className} h-[34px]`} />
            )}
        </label>
    );
}

/** Dialog: scrim and a centered Surface (90% wide, 16dp corners) */
export function Dialog({ children, onDismiss, label, className = "" }: { children: ReactNode; onDismiss: () => void; label: string; className?: string }) {
    return (
        <div className="ek-scrim absolute inset-0 z-40 grid place-items-center bg-black/45 p-[5%]" onClick={onDismiss}>
            <div role="dialog" aria-label={label} className={`ek-dialog w-full max-w-[320px] rounded-[10px] bg-surface text-on-surface shadow-xl ${className}`} onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </div>
    );
}

/** Close IconButton used in the dialog headers */
export function CloseBtn({ onClick, label = "إغلاق" }: { onClick: () => void; label?: string }) {
    return (
        <button type="button" aria-label={label} onClick={onClick} className="m3-state grid h-7 w-7 shrink-0 place-items-center rounded-full text-on-surface">
            <CloseIcon className="h-4 w-4" />
        </button>
    );
}

/** ModalBottomSheet with its drag handle; capped at the M3 sheet width on large screens */
export function Sheet({ children, onDismiss, label }: { children: ReactNode; onDismiss: () => void; label: string }) {
    return (
        <div className="ek-scrim absolute inset-0 z-30 flex items-end justify-center bg-black/35" onClick={onDismiss}>
            <div role="dialog" aria-label={label} className="ek-sheet max-h-[88%] w-full max-w-[420px] overflow-y-auto rounded-t-[18px] bg-surface-container-low text-on-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-center py-2.5">
                    <span className="h-[3px] w-[22px] rounded-full bg-on-surface-variant/40" />
                </div>
                {children}
            </div>
        </div>
    );
}
