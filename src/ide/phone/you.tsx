import { type CSSProperties, type MouseEvent, useEffect } from "react";
import { MdCheck, MdDarkMode, MdLightMode, MdPalette } from "react-icons/md";
import { shapePath } from "../../utils/shapes.ts";
import { usePhone } from "./nav.ts";
import { Shape, ShapeIcon } from "./shapes.tsx";
import { DEFAULT_WALLPAPER, type PhoneTheme, type Wallpaper, WALLPAPERS, wallpaperById, wallpaperSwatch } from "./you.ts";

/* Material You on the phone: the wallpaper artwork, Home's backdrop and the "Wallpaper & style" sheet. */

/** A wallpaper's artwork: its gradient with expressive shapes, cropped to fill any box */
export function WallpaperArt({ wallpaper, theme, className = "" }: { wallpaper: Wallpaper; theme: PhoneTheme; className?: string }) {
    const look = wallpaper[theme];
    return (
        <div className={`overflow-hidden ${className}`} style={{ background: look.bg }} aria-hidden>
            <svg viewBox="0 0 90 160" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
                {wallpaper.art.map((s, i) => (
                    <path
                        key={i}
                        d={shapePath(s.shape, s.size)}
                        fill={look.fills[s.fill]}
                        opacity={0.85}
                        transform={`translate(${s.x} ${s.y}) rotate(${s.rotate ?? 0} ${s.size / 2} ${s.size / 2})`}
                    />
                ))}
            </svg>
        </div>
    );
}

/** Home's wallpaper: behind the top of the screen, fading into the surface so text stays readable */
export function WallpaperBackdrop() {
    const { wallpaper, theme } = usePhone();
    if (wallpaper === DEFAULT_WALLPAPER) return null;
    return (
        <div key={wallpaper} className="phone-you-wall pointer-events-none absolute inset-0" aria-hidden>
            <WallpaperArt wallpaper={wallpaperById(wallpaper)} theme={theme} className={`h-full w-full ${theme === "dark" ? "opacity-60" : "opacity-70"}`} />
        </div>
    );
}

/** M3 palette swatch: a circle split into primary (top half), secondary and tertiary (bottom quarters) */
export function PaletteSwatch({ colors, size = 28 }: { colors: [string, string, string]; size?: number }) {
    const [p, s, t] = colors;
    return (
        <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className="shrink-0 drop-shadow-[0_1px_1px_rgb(0_0_0/0.25)]">
            <path d="M0 10a10 10 0 0 1 20 0z" fill={p} />
            <path d="M0 10h10v10A10 10 0 0 1 0 10z" fill={s} />
            <path d="M10 10h10a10 10 0 0 1-10 10z" fill={t} />
        </svg>
    );
}

interface SheetProps {
    onPick: (id: string, e: MouseEvent<HTMLElement>) => void;
    onClose: () => void;
}

/** "Wallpaper & style": a bottom sheet of wallpapers, each with the palette it gives the phone, and the theme */
export function WallpaperSheet({ onPick, onClose }: SheetProps) {
    const { wallpaper, theme, toggleTheme } = usePhone();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="absolute inset-0 z-[46] flex flex-col justify-end" data-egg-calm onPointerDown={(e) => e.stopPropagation()}>
            <div className="phone-you-scrim absolute inset-0 bg-surface-container-lowest/60" onClick={onClose} />
            {/* On foldable and tablet screens the sheet keeps M3's capped width, centred, and the wallpapers fit one row */}
            <div
                role="dialog"
                aria-modal
                aria-labelledby="phone-you-title"
                className="phone-you-sheet phone-scroll relative max-h-[82%] w-full self-center overflow-y-auto rounded-t-[28px] medium:max-w-[440px] bg-surface-container-low px-4 pb-4 text-on-surface shadow-[0_-8px_24px_rgb(0_0_0/0.3)]"
            >
                <button type="button" onClick={onClose} aria-label="Close" className="mx-auto flex h-6 w-16 items-center justify-center">
                    <span className="h-1 w-8 rounded-full bg-on-surface-variant/50" />
                </button>
                <div className="flex items-center gap-3">
                    <ShapeIcon icon={MdPalette} shape="flower" tone="primary" size={38} />
                    <div className="min-w-0">
                        <h2 id="phone-you-title" className="m3x-title text-[17px]">
                            Wallpaper &amp; style
                        </h2>
                        <p className="m3-body-sm text-on-surface-variant">The app's colours come from your wallpaper.</p>
                    </div>
                </div>

                <div role="radiogroup" aria-label="Wallpaper" className="mt-4 grid grid-cols-3 gap-x-2 gap-y-3 compact:grid-cols-2 medium:grid-cols-6">
                    {WALLPAPERS.map((w, i) => {
                        const selected = w.id === wallpaper;
                        return (
                            <button
                                key={w.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                data-wallpaper={w.id}
                                onClick={(e) => onPick(w.id, e)}
                                className="m3x-item group flex flex-col items-center gap-1.5 outline-none"
                                style={{ "--i": i } as CSSProperties}
                            >
                                <span
                                    className={`m3x-press relative block aspect-[9/14] w-full overflow-hidden rounded-[18px] ring-offset-2 ring-offset-surface-container-low transition-[box-shadow,border-radius] duration-300 group-focus-visible:ring-2 group-focus-visible:ring-on-surface ${
                                        selected ? "rounded-[26px] ring-[3px] ring-primary" : ""
                                    }`}
                                >
                                    <WallpaperArt wallpaper={w} theme={theme} className="absolute inset-0" />
                                    <span className="absolute inset-x-0 bottom-1.5 flex justify-center">
                                        <PaletteSwatch colors={wallpaperSwatch(w)} size={26} />
                                    </span>
                                    {selected && (
                                        <span className="m3x-pop absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center text-on-primary">
                                            <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary" />
                                            <MdCheck size={13} className="relative" />
                                        </span>
                                    )}
                                </span>
                                <span className={`m3-label-md truncate ${selected ? "text-primary" : "text-on-surface-variant"}`}>{w.id === DEFAULT_WALLPAPER ? "Default" : w.name}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Light / dark: a connected two-segment button */}
                <div className="mt-4 flex gap-0.5" role="radiogroup" aria-label="Theme">
                    {(["light", "dark"] as const).map((t) => {
                        const on = theme === t;
                        const Icon = t === "light" ? MdLightMode : MdDarkMode;
                        return (
                            <button
                                key={t}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => !on && toggleTheme()}
                                className={`m3-state m3x-press m3-label-lg flex h-10 flex-1 items-center justify-center gap-1.5 transition-[border-radius,background-color] duration-300 ${
                                    t === "light" ? "rounded-l-full rounded-r-md" : "rounded-l-md rounded-r-full"
                                } ${on ? "rounded-full! bg-secondary-container text-on-secondary-container" : "bg-surface-container-high text-on-surface-variant"}`}
                            >
                                {on ? <MdCheck size={16} /> : <Icon size={16} />}
                                {t === "light" ? "Light" : "Dark"}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

/** The new colour spreading from the tapped wallpaper in a turning sunny shape, while the roles cross-fade */
export function ThemeBurst({ x, y, radius, color, onDone }: { x: number; y: number; radius: number; color: string; onDone: () => void }) {
    return (
        <span
            className="phone-you-burst pointer-events-none absolute z-[48]"
            style={{ left: x - radius, top: y - radius, width: radius * 2, height: radius * 2 }}
            onAnimationEnd={onDone}
            aria-hidden
        >
            <Shape name="sunny" className="h-full w-full" style={{ fill: color }} />
        </span>
    );
}
