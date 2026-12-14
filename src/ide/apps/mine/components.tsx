import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { MdBluetooth, MdOutlineLocationOn } from "react-icons/md";
import { asset } from "../../../utils/content.ts";
import { useMine } from "./state.ts";
import { S } from "./strings.ts";

/**
 * A bottom sheet over the map, as in the demo (map scene, building, place, saved locations). On foldables and
 * tablets it floats as a side panel, so the map stays in view.
 */
export function Sheet({ children, onClose, className = "" }: { children: ReactNode; onClose?: () => void; className?: string }) {
    const { wide } = useMine();
    return (
        <section
            onClick={(e) => e.stopPropagation()}
            className={`absolute z-20 flex flex-col bg-surface-container-low text-on-surface shadow-[0_-6px_24px_rgba(0,0,0,0.35)] ${
                wide ? "ek-dialog bottom-3 left-3 top-[64px] w-[290px] rounded-[24px]" : "ek-sheet inset-x-0 bottom-0 max-h-[64%] rounded-t-[26px]"
            } ${className}`}
        >
            {!wide && (
                <button type="button" aria-label={S.close} onClick={onClose} className="mx-auto flex h-[22px] w-16 shrink-0 items-center justify-center">
                    <span className="h-1 w-8 rounded-full bg-on-surface-variant/50" />
                </button>
            )}
            <div className={`phone-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4 ${wide ? "pt-4" : ""}`}>{children}</div>
        </section>
    );
}

export function Btn({
    children,
    onClick,
    kind = "filled",
    icon,
    disabled,
    className = "",
}: {
    children: ReactNode;
    onClick?: () => void;
    kind?: "filled" | "tonal" | "dark" | "outline" | "text" | "danger";
    icon?: ReactNode;
    disabled?: boolean;
    className?: string;
}) {
    const look = {
        filled: "bg-primary text-on-primary",
        tonal: "bg-surface-container-highest text-on-surface",
        dark: "bg-primary-container text-on-primary-container",
        outline: "border border-outline text-primary",
        text: "text-primary",
        danger: "bg-error/15 text-error",
    }[kind];
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={`relative inline-flex h-[36px] shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full px-4 text-[12.5px] font-medium transition-[filter,opacity] hover:brightness-110 active:scale-[0.98] disabled:opacity-40 ${look} ${className}`}
        >
            {icon}
            {children}
        </button>
    );
}

export function IconBtn({ label, onClick, children, className = "" }: { label: string; onClick?: () => void; children: ReactNode; className?: string }) {
    return (
        <button type="button" aria-label={label} title={label} onClick={onClick} className={`relative flex size-[36px] shrink-0 items-center justify-center overflow-hidden rounded-full text-on-surface-variant hover:bg-on-surface/10 ${className}`}>
            {children}
        </button>
    );
}

/** The demo's red place icon */
export function PoiBadge({ icon: Icon, size = 34, color = "var(--mine-poi)" }: { icon: IconType; size?: number; color?: string }) {
    return (
        <span className="flex shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_6px_rgba(0,0,0,0.3)]" style={{ width: size, height: size, background: color }}>
            <Icon style={{ fontSize: size * 0.55 }} />
        </span>
    );
}

/** Android's location permission dialog, as the demo shows it on start */
export function LocationDialog({ onAllow, onDeny }: { onAllow: () => void; onDeny: () => void }) {
    const option = (label: string, precise: boolean) => (
        <div className="flex flex-col items-center gap-1.5">
            <svg viewBox="0 0 80 80" className={`size-[68px] rounded-full ${precise ? "ring-2 ring-primary" : ""}`} aria-hidden>
                <circle cx="40" cy="40" r="40" style={{ fill: precise ? "var(--color-primary-container)" : "var(--color-surface-container-highest)" }} />
                <g style={{ stroke: "var(--color-on-surface-variant)" }} strokeWidth="1.2" fill="none" opacity="0.6">
                    {precise ? (
                        <path d="M0 30 L80 22 M0 52 L80 60 M24 0 L30 80 M54 0 L48 80 M0 8 L72 80" />
                    ) : (
                        <path d="M0 50 C20 40 30 60 50 44 S70 30 80 36 M18 0 C26 30 10 50 30 80 M60 0 C50 30 70 50 56 80" style={{ stroke: "var(--color-tertiary)" }} />
                    )}
                </g>
                {precise && (
                    <g transform="translate(40 40)">
                        <circle r="13" style={{ fill: "var(--color-primary)" }} opacity="0.25" />
                        <path d="M0 6 C-6 -1 -7 -4 -7 -7 A7 7 0 0 1 7 -7 C7 -4 6 -1 0 6Z" transform="translate(0 -4)" style={{ fill: "var(--color-primary)" }} />
                    </g>
                )}
            </svg>
            <span className={`text-[11.5px] ${precise ? "font-semibold" : ""}`}>{label}</span>
        </div>
    );
    // A bottom sheet on phones; on foldables and tablets a centred dialog of capped width, as Android shows it there
    const { wide } = useMine();
    return (
        <div className={`ek-scrim absolute inset-0 z-40 flex bg-black/50 p-2.5 ${wide ? "items-center justify-center" : "items-end"}`} onClick={(e) => e.stopPropagation()}>
            <div className={`${wide ? "ek-dialog max-w-[340px]" : "ek-sheet"} w-full rounded-[26px] bg-surface-container-high p-4 text-center text-on-surface`}>
                <MdOutlineLocationOn className="mx-auto text-[22px] text-on-surface-variant" />
                <p className="mx-auto mt-2 max-w-[230px] text-[14px] font-semibold leading-[19px]">{S.allowLocation(S.appName)}</p>
                <div className="my-4 flex justify-center gap-7">
                    {option(S.precise, true)}
                    {option(S.approximate, false)}
                </div>
                <div className="flex flex-col gap-2">
                    <Btn onClick={onAllow} className="h-[38px] w-full">
                        {S.whileUsing}
                    </Btn>
                    <Btn kind="tonal" onClick={onAllow} className="h-[38px] w-full">
                        {S.onlyThisTime}
                    </Btn>
                    <Btn kind="tonal" onClick={onDeny} className="h-[38px] w-full">
                        {S.dontAllow}
                    </Btn>
                </div>
            </div>
        </div>
    );
}

/** The demo's "Bluetooth Required" alert */
export function BluetoothDialog({ onEnable, onCancel }: { onEnable: () => void; onCancel: () => void }) {
    return (
        <div className="ek-scrim absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="ek-dialog w-full max-w-[300px] rounded-[26px] bg-surface-container-high p-5 text-on-surface">
                <MdBluetooth className="text-[22px] text-primary" />
                <h3 className="mt-2 text-[19px] leading-[25px]">{S.btTitle}</h3>
                <p className="mt-3 text-[12.5px] leading-[18px] text-on-surface-variant">{S.btText}</p>
                <div className="mt-5 flex justify-end gap-1">
                    <Btn kind="text" onClick={onCancel} className="px-3">
                        {S.cancel}
                    </Btn>
                    <Btn kind="text" onClick={onEnable} className="px-3">
                        {S.enableBt}
                    </Btn>
                </div>
            </div>
        </div>
    );
}

export function Toast() {
    const { state } = useMine();
    if (!state.toast) return null;
    return (
        <div key={state.toast.key} className="m3-snackbar pointer-events-none absolute inset-x-[52px] top-[66px] z-50 flex justify-center">
            <span className="rounded-full bg-inverse-surface px-3.5 py-2 text-center text-[11.5px] text-inverse-on-surface shadow-lg">{state.toast.text}</span>
        </div>
    );
}

export function SplashScreen() {
    return (
        <div className="flex h-full flex-col items-center justify-center bg-surface text-on-surface">
            <div className="mine-splash flex flex-col items-center">
                <span className="relative flex size-[92px] items-center justify-center">
                    <span className="mine-ping absolute inset-0 rounded-full border-2 border-primary/50" />
                    <img src={asset("img/mine/icon.webp")} alt="" className="size-[92px] rounded-full" />
                </span>
                <p className="mt-5 text-[22px] font-semibold italic tracking-tight">{S.splashBy}</p>
                <p className="text-[13px] text-on-surface-variant">{S.splashTitle}</p>
            </div>
            <p className="ek-fade-in absolute bottom-8 text-[10.5px] text-on-surface-variant/80">{S.splashFooter}</p>
        </div>
    );
}

/** Onboarding art, one per page: search and a pin, the floor stack, a route, a heading arrow */
function OnboardingArt({ page }: { page: number }) {
    const plate = (y: number, opacity: number, key: number) => (
        <g key={key} transform={`translate(0 ${y})`} opacity={opacity}>
            <path d="M60 30 L120 6 L180 30 L120 54 Z" className="fill-surface-container-highest" style={{ stroke: "var(--mine-ghost)" }} strokeWidth="1.2" />
            <path d="M90 18 L110 26 M150 18 L130 26 M120 30 L120 54" style={{ stroke: "var(--mine-ghost)" }} strokeWidth="1" opacity="0.6" />
        </g>
    );
    return (
        <svg viewBox="0 0 240 150" className="w-full max-w-[260px] compact:max-w-[170px]" aria-hidden>
            {page === 0 && (
                <g>
                    {plate(70, 1, 0)}
                    <g className="mine-bounce" style={{ transformBox: "fill-box", transformOrigin: "bottom" }}>
                        <path d="M120 96 C108 82 104 75 104 68 A16 16 0 0 1 136 68 C136 75 132 82 120 96Z" style={{ fill: "var(--mine-poi)" }} />
                        <circle cx="120" cy="68" r="6" fill="white" />
                    </g>
                    <rect x="40" y="14" width="160" height="26" rx="13" className="fill-surface-container-high" />
                    <circle cx="57" cy="27" r="5" fill="none" className="stroke-on-surface-variant" strokeWidth="1.6" />
                    <path d="M61 31 L65 35" className="stroke-on-surface-variant" strokeWidth="1.6" />
                    <rect x="72" y="24" width="70" height="6" rx="3" className="fill-on-surface-variant" opacity="0.5" />
                </g>
            )}
            {page === 1 && <g className="mine-float">{[plate(84, 0.55, 0), plate(54, 0.8, 1), plate(24, 1, 2)]}</g>}
            {page === 1 && (
                <g>
                    <rect x="196" y="40" width="26" height="70" rx="10" className="fill-surface-container-high" />
                    {[0, 1, 2].map((i) => (
                        <rect key={i} x="200" y={46 + i * 21} width="18" height="17" rx="6" className={i === 1 ? "fill-primary" : "fill-transparent"} />
                    ))}
                </g>
            )}
            {page === 2 && (
                <g>
                    {plate(56, 1, 0)}
                    <path d="M72 86 L120 66 L146 76 L168 86" fill="none" style={{ stroke: "var(--mine-path)" }} strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 8" className="mine-march" />
                    <circle cx="72" cy="86" r="5" style={{ fill: "var(--mine-path)" }} />
                    <circle cx="168" cy="86" r="5" style={{ fill: "var(--color-tertiary)" }} />
                    <rect x="22" y="112" width="86" height="26" rx="10" className="fill-surface-container-high" />
                    <rect x="32" y="122" width="40" height="6" rx="3" className="fill-on-surface-variant" opacity="0.6" />
                    <rect x="132" y="112" width="86" height="26" rx="10" className="fill-surface-container-high" />
                    <rect x="142" y="122" width="52" height="6" rx="3" className="fill-on-surface-variant" opacity="0.6" />
                </g>
            )}
            {page === 3 && (
                <g>
                    {plate(62, 1, 0)}
                    <circle cx="120" cy="92" r="26" style={{ fill: "var(--mine-path)" }} className="mine-pulse" />
                    <circle cx="120" cy="92" r="15" fill="white" />
                    <path d="M120 82 L127 100 L120 96 L113 100 Z" style={{ fill: "var(--mine-path)" }} />
                    <rect x="40" y="10" width="160" height="34" rx="12" className="fill-primary-container" />
                    <path d="M56 34 V24 H66 M62 20 L66 24 L62 28" fill="none" className="stroke-on-primary-container" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="78" y="18" width="50" height="7" rx="3.5" className="fill-on-primary-container" />
                    <rect x="78" y="30" width="80" height="5" rx="2.5" className="fill-on-primary-container" opacity="0.6" />
                </g>
            )}
        </svg>
    );
}

/** What the app is about, before the permission dialogs: four pages, then Get started */
export function Onboarding({ page, onPage, onDone }: { page: number; onPage: (p: number) => void; onDone: () => void }) {
    const pages = S.onboarding;
    const last = page === pages.length - 1;
    // Foldables and tablets (landscape, short): the picture beside the text, and the dots beside a button of capped width
    const { wide } = useMine();
    return (
        <div className="absolute inset-0 z-40 flex flex-col bg-surface text-on-surface" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 pt-3">
                <span className="flex items-center gap-2 text-[12px] font-medium text-on-surface-variant">
                    <img src={asset("img/mine/icon.webp")} alt="" className="size-[22px] rounded-full" />
                    {S.appName}
                </span>
                {!last && (
                    <Btn kind="text" onClick={onDone} className="h-[30px] px-3">
                        {S.skip}
                    </Btn>
                )}
            </div>
            {/* The page scrolls if it can't fit, so it never runs into the dots and the button */}
            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-6">
                <div key={page} className={`ek-slide-left mx-auto flex min-h-full items-center justify-center py-3 ${wide ? "max-w-[620px] flex-row gap-6 text-left" : "flex-col text-center"}`}>
                    <div className={`flex justify-center rounded-[28px] bg-surface-container-low px-3 py-5 compact:rounded-[22px] compact:py-2.5 ${wide ? "w-1/2 shrink-0" : "w-full"}`}>
                        <OnboardingArt page={page} />
                    </div>
                    <div className={wide ? "min-w-0 flex-1" : "contents"}>
                        <h2 className={`text-[20px] font-semibold leading-[26px] compact:mt-4 compact:text-[17px] compact:leading-[22px] ${wide ? "" : "mt-6"}`}>{pages[page].title}</h2>
                        <p className="mt-2 max-w-[320px] text-[13px] leading-[19px] text-on-surface-variant compact:text-[12px] compact:leading-[17px]">{pages[page].text}</p>
                        {last && <p className="mt-3 text-[11px] text-on-surface-variant/80">{S.demoNote}</p>}
                    </div>
                </div>
            </div>
            <div className={`shrink-0 px-5 pb-5 pt-2 compact:pb-4 ${wide ? "mx-auto flex w-full max-w-[668px] items-center justify-between gap-4" : ""}`}>
                <div className={`flex justify-center gap-1.5 ${wide ? "" : "mb-4 compact:mb-3"}`}>
                    {pages.map((_, i) => (
                        <button key={i} type="button" aria-label={`${i + 1}`} onClick={() => onPage(i)} className={`h-[7px] rounded-full transition-all duration-300 ${i === page ? "w-6 bg-primary" : "w-[7px] bg-on-surface-variant/40"}`} />
                    ))}
                </div>
                <Btn onClick={() => (last ? onDone() : onPage(page + 1))} className={`h-[42px] text-[13.5px] ${wide ? "w-[220px]" : "w-full"}`}>
                    {last ? S.getStarted : S.next}
                </Btn>
            </div>
        </div>
    );
}
