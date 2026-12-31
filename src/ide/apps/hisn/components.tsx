import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { MdArrowBack, MdArrowForward, MdCheck, MdClose, MdLockOutline } from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { useHisn } from "./state.ts";
import type { StringKey } from "./strings.ts";

/* Shared pieces from ui/common. Sizes are the Compose dp values × about 0.65. */

/** The main action: teal on a page, morning light on the deep ground */
export function MainButton({ children, onClick, deep = false, disabled = false, busy = false }: { children: ReactNode; onClick: () => void; deep?: boolean; disabled?: boolean; busy?: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled || busy}
            className={`m3-state flex min-h-[36px] w-full items-center justify-center gap-2 rounded-[12px] px-3 py-2 text-center text-[11.5px] font-semibold leading-snug ${
                deep ? "bg-[#ffb48f] text-[#10262a]" : "bg-primary text-on-primary"
            } ${disabled ? "opacity-40" : ""}`}
        >
            {busy && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
            {children}
        </button>
    );
}

export function QuietButton({ children, onClick, deep = false }: { children: ReactNode; onClick: () => void; deep?: boolean }) {
    return (
        <button type="button" onClick={onClick} className={`m3-state w-full rounded-[12px] py-2 text-[11.5px] font-semibold ${deep ? "text-[#d6e5e6]" : "text-primary"}`}>
            {children}
        </button>
    );
}

/** A page with a way back, a title, and its action at the bottom */
export function Page({ title, text, onBack, children, footer }: { title?: string; text?: string; onBack: () => void; children?: ReactNode; footer?: ReactNode }) {
    const { state, t } = useHisn();
    const Back = state.lang === "ar" ? MdArrowForward : MdArrowBack;
    return (
        <div className="flex h-full flex-col bg-surface">
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                <div className="mx-auto max-w-[400px]">
                    <button type="button" onClick={onBack} aria-label={t("back")} className="m3-state -ms-2 grid h-9 w-9 place-items-center rounded-full">
                        <Back size={18} />
                    </button>
                    {title && <h2 className="mt-1 text-[17px] font-semibold leading-snug">{title}</h2>}
                    {text && <p className="mt-1.5 text-[11.5px] leading-relaxed text-on-surface-variant">{text}</p>}
                    {children}
                </div>
            </div>
            {footer && (
                <div className="shrink-0 px-4 pb-1 pt-2">
                    <div className="mx-auto max-w-[400px]">{footer}</div>
                </div>
            )}
        </div>
    );
}

/** Points with a check, or a cross for a limit */
export function Points({ items, limits = [] }: { items: StringKey[]; limits?: StringKey[] }) {
    const { t } = useHisn();
    return (
        <ul className="mt-3 space-y-2 text-[11px] leading-relaxed">
            {[...items, ...limits].map((key) => (
                <li key={key} className="flex gap-2">
                    {limits.includes(key) ? <MdClose size={14} className="mt-0.5 shrink-0 text-error" /> : <MdCheck size={14} className="mt-0.5 shrink-0 text-primary" />}
                    <span>{t(key)}</span>
                </li>
            ))}
        </ul>
    );
}

export function Note({ children, icon: Icon = MdLockOutline }: { children: ReactNode; icon?: IconType }) {
    return (
        <p className="mt-3 flex gap-2.5 rounded-[12px] bg-surface-container p-3 text-[11px] leading-relaxed">
            <Icon size={15} className="mt-0.5 shrink-0 text-primary" />
            <span>{children}</span>
        </p>
    );
}

/** One choice out of a few */
export function Choice({ selected, onClick, title, children }: { selected: boolean; onClick: () => void; title: string; children?: ReactNode }) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={onClick}
            className={`m3-state flex w-full items-center gap-3 rounded-[12px] border p-3 text-start ${selected ? "border-primary bg-primary-container" : "border-outline"}`}
        >
            <span className={`grid h-[14px] w-[14px] shrink-0 place-items-center rounded-full border-[1.5px] ${selected ? "border-primary" : "border-on-surface-variant"}`}>
                <span className={`h-[7px] w-[7px] rounded-full bg-primary transition-transform duration-200 ${selected ? "scale-100" : "scale-0"}`} />
            </span>
            <span className="min-w-0 text-[10.5px] leading-relaxed">
                <span className="block text-[11.5px] font-semibold">{title}</span>
                {children}
            </span>
        </button>
    );
}

/** The arch with the morning behind it */
export const Arch = ({ className = "" }: { className?: string }) => <img src={asset("img/hisn/arch.svg")} alt="" draggable={false} className={className} />;

export const Lantern = ({ className = "" }: { className?: string }) => <img src={asset("img/hisn/lantern.svg")} alt="" draggable={false} className={`hsn-lantern ${className}`} />;
