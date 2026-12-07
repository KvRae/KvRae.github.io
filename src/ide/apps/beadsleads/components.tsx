import type { CSSProperties, ReactNode } from "react";
import type { IconType } from "react-icons";
import { img, stagger } from "./assets.ts";
import { type Level, LEVELS } from "./game.ts";
import { useBl } from "./state.ts";

export type Tone = "green" | "yellow" | "blue" | "red" | "cream";

/**
 * A cream card with its title on a ribbon across the top edge. Every panel of the game (welcome, sign in, menus,
 * pause, game over) is one, so the screens share one look. Never wider than the screen allows.
 */
export function Panel({ title, tone = "yellow", width = 230, children, className = "" }: { title?: ReactNode; tone?: Tone; width?: number; children: ReactNode; className?: string }) {
    return (
        <section className={`bl-pop relative mx-auto flex shrink-0 flex-col items-center ${title ? "mt-5" : ""} ${className}`} style={{ width: `min(${width}px, 90cqw)` }}>
            <div className="bl-card flex w-full flex-col items-center px-4 pb-5 pt-4">
                {title && <div className="h-5" />}
                {children}
            </div>
            {title && (
                <h2 className={`bl-ribbon bl-${tone} absolute -top-5 left-1/2 max-w-[92%] -translate-x-1/2 whitespace-nowrap px-4 py-1.5`}>
                    <span className="bl-ink block text-center text-[19px] leading-none">{title}</span>
                </h2>
            )}
        </section>
    );
}

/** Small text in the rounded body font, cocoa on cream */
export function Note({ children, i, className = "" }: { children: ReactNode; i?: number; className?: string }) {
    return (
        <p className={`text-center font-fredoka text-[12px] font-medium leading-snug text-on-surface-variant ${i === undefined ? "" : "bl-in"} ${className}`} style={i === undefined ? undefined : stagger(i)}>
            {children}
        </p>
    );
}

interface BtnProps {
    children: ReactNode;
    onClick: () => void;
    tone?: Tone;
    size?: "lg" | "md" | "sm";
    icon?: IconType;
    className?: string;
    label?: string;
    /** Place in the card's entrance stagger */
    i?: number;
}

const SIZE = {
    lg: "min-h-12 px-5 text-[21px] gap-2",
    md: "min-h-10 px-4 text-[17px] gap-1.5",
    sm: "min-h-8 px-3 text-[14px] gap-1",
};

/** A chunky candy button; every press plays the game's ClickSound */
export function Btn({ children, onClick, tone = "green", size = "md", icon: Icon, className = "", label, i }: BtnProps) {
    const { click } = useBl();
    const cream = tone === "cream";
    return (
        <button
            type="button"
            aria-label={label}
            style={i === undefined ? undefined : stagger(i)}
            onClick={() => {
                click();
                onClick();
            }}
            className={`bl-btn bl-${tone} flex items-center justify-center whitespace-pre-line leading-none ${SIZE[size]} ${i === undefined ? "" : "bl-in"} ${className}`}
        >
            {Icon && <Icon aria-hidden className={`shrink-0 ${cream ? "text-on-surface" : "text-white drop-shadow-[0_2px_0_var(--bl-ink)]"}`} size={size === "lg" ? 24 : size === "md" ? 19 : 15} />}
            <span className={cream ? "font-candy text-on-surface" : "bl-ink"}>{children}</span>
        </button>
    );
}

/** Round icon button (feedback, how to play, rate, pause) */
export function RoundBtn({ icon: Icon, label, onClick, tone = "cream", size = 44, className = "", style }: { icon: IconType; label: string; onClick: () => void; tone?: Tone; size?: number; className?: string; style?: CSSProperties }) {
    const { click } = useBl();
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={() => {
                click();
                onClick();
            }}
            className={`bl-btn bl-${tone} grid shrink-0 place-items-center rounded-full! ${className}`}
            style={{ width: size, height: size, ...style }}
        >
            <Icon aria-hidden size={size * 0.5} className={tone === "cream" ? "text-on-surface" : "text-white drop-shadow-[0_2px_0_var(--bl-ink)]"} />
        </button>
    );
}

/** Text field: white inset with a cocoa outline */
export function Field({ value, onChange, placeholder, type = "text", small = false }: { value: string; onChange: (v: string) => void; placeholder: string; type?: string; small?: boolean }) {
    return (
        <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder.replace(/\.\.\..*$/, "")}
            className={`h-10 w-full rounded-xl border-[3px] border-[var(--bl-ink)] bg-white px-3 font-fredoka font-medium text-on-surface shadow-[inset_0_3px_0_rgb(59_35_20/0.12)] outline-none placeholder:text-on-surface-variant/70 focus:border-[var(--bl-blue-d)] ${small ? "text-[13px] placeholder:text-[11.5px]" : "text-[13.5px]"}`}
        />
    );
}

/** A few beads drifting behind the menus */
const DRIFT = [
    { x: "8%", y: "12%", s: 26, p: 1, t: "13s", d: "0s", dx: "18px", dy: "26px" },
    { x: "82%", y: "8%", s: 20, p: 2, t: "11s", d: "-3s", dx: "-16px", dy: "30px" },
    { x: "88%", y: "62%", s: 30, p: 1, t: "15s", d: "-6s", dx: "-20px", dy: "-24px" },
    { x: "4%", y: "70%", s: 22, p: 2, t: "12s", d: "-2s", dx: "22px", dy: "-18px" },
    { x: "46%", y: "90%", s: 16, p: 1, t: "10s", d: "-5s", dx: "14px", dy: "-28px" },
] as const;

/** Scene background: the game's wood (menus) or the game background picked in Settings, with a warm vignette */
export function Backdrop({ kind, beads = false }: { kind: "wood" | "default" | "classic"; beads?: boolean }) {
    const src = kind === "wood" ? "wood.webp" : kind === "default" ? "bg-default.webp" : "bg-classic.webp";
    return (
        <div aria-hidden className="bl-bleed absolute inset-x-0 overflow-hidden bg-[var(--bl-wood)] bg-cover bg-center" style={{ backgroundImage: `url(${img(src)})` }}>
            <div className="bl-vignette absolute inset-0" />
            {beads &&
                DRIFT.map((b, i) => (
                    <span
                        key={i}
                        className="bl-bead bl-drift absolute opacity-70"
                        style={{ left: b.x, top: b.y, width: b.s, height: b.s, "--bead": `var(--bl-p${b.p})`, "--t": b.t, "--d": b.d, "--dx": b.dx, "--dy": b.dy } as CSSProperties}
                    />
                ))}
        </div>
    );
}

/** A glossy bead in a player's colour */
export function BeadDot({ player, size, className = "", style }: { player: 1 | 2; size: number; className?: string; style?: CSSProperties }) {
    return <span aria-hidden className={`bl-bead block shrink-0 ${className}`} style={{ width: size, height: size, "--bead": `var(--bl-p${player})`, ...style } as CSSProperties} />;
}

/** CPU level as dots: one filled per step */
export function LevelDots({ level }: { level: Level }) {
    const n = LEVELS.indexOf(level);
    return (
        <span aria-hidden className="flex gap-0.5">
            {LEVELS.map((l, k) => (
                <span key={l} className={`h-2 w-2 rounded-full border-2 border-[var(--bl-ink)] ${k <= n ? "bg-white" : "bg-[rgb(59_35_20/0.25)]"}`} />
            ))}
        </span>
    );
}
