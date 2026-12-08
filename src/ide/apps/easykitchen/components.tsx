import { type ComponentType, type ReactNode, useState } from "react";
import type { IconType } from "react-icons";
import { MdAdd, MdArrowBack, MdClear, MdDarkMode, MdFavorite, MdFavoriteBorder, MdLightMode, MdPlace, MdRefresh, MdRestaurant, MdVisibility, MdVisibilityOff, MdWarning } from "react-icons/md";
import { categoryImage, ingredientImage, type Meal, thumb } from "./data.ts";
import { useEk } from "./state.ts";
import { asset } from "../../../utils/content.ts";

/*
 * Easy Kitchen's shared composables (presentation/miscellaneous/components), rebuilt for the web.
 * Sizes follow the Compose dp values scaled to the mock phone (about 0.65×); colors are the app's scheme roles.
 */

type AnyIcon = IconType | ComponentType<{ size?: number; className?: string }>;

/** Adaptive list of image cards: one column on phones, two on foldables, three on tablets */
export const CARD_GRID = "grid content-start gap-2.5 medium:grid-cols-2 expanded:grid-cols-3";

/** Easy Kitchen's launcher icon (adaptive-icon foreground) */
export function EkIcon({ className = "h-10 w-10" }: { className?: string }) {
    return <img src={asset("img/easy-kitchen/icon-tile.webp")} alt="" draggable={false} className={`rounded-[11px] object-cover shadow-sm ${className}`} />;
}

/** Remote image with the app's shimmer placeholder while it loads */
export function Img({ src, alt = "", className = "", fit = "cover" }: { src: string; alt?: string; className?: string; fit?: "cover" | "contain" }) {
    const [loaded, setLoaded] = useState(false);
    return (
        <span className={`relative block overflow-hidden ${loaded ? "" : "ek-shimmer bg-surface-container-highest"} ${className}`}>
            <img
                src={src}
                alt={alt}
                loading="lazy"
                draggable={false}
                onLoad={() => setLoaded(true)}
                className={`h-full w-full transition-opacity duration-300 ${fit === "cover" ? "object-cover" : "object-contain"} ${loaded ? "opacity-100" : "opacity-0"}`}
            />
        </span>
    );
}

/** FormButton (Buttons.kt): primary, radius 16dp, bold label with letter spacing */
export function FormButton({ children, onClick, disabled, className = "" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`m3-state h-[38px] w-full rounded-[11px] bg-primary text-[13px] font-bold tracking-[0.06em] text-on-primary shadow-sm shadow-primary/30 transition active:shadow-md disabled:opacity-50 disabled:shadow-none ${className}`}
        >
            {children}
        </button>
    );
}

interface FieldProps {
    label: string;
    placeholder: string;
    icon: AnyIcon;
    value: string;
    onChange: (value: string) => void;
    password?: boolean;
    error?: string;
}

/** TextInput / PasswordInput: OutlinedTextField, radius 16dp, primary leading icon, floating label */
export function TextField({ label, placeholder, icon: Icon, value, onChange, password = false, error }: FieldProps) {
    const [focused, setFocused] = useState(false);
    const [visible, setVisible] = useState(false);
    const floated = focused || value.length > 0;
    return (
        <div className="py-[3px]">
            <label
                className={`relative flex h-[40px] items-center gap-2 rounded-[11px] border bg-surface px-2.5 transition-colors ${
                    error ? "border-error" : focused ? "border-2 border-primary px-[9px]" : "border-outline-variant"
                }`}
            >
                <Icon size={17} className={error ? "text-error" : "text-primary"} />
                <span
                    className={`pointer-events-none absolute left-8 transition-all duration-150 ${
                        floated ? `-top-[8px] left-2.5 bg-surface px-1 text-[10px] ${focused ? "text-primary" : "text-on-surface-variant"}` : "top-1/2 -translate-y-1/2 text-[12px] text-on-surface-variant"
                    } font-medium`}
                >
                    {label}
                </span>
                <input
                    type={password && !visible ? "password" : "text"}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder={focused ? placeholder : ""}
                    className="min-w-0 flex-1 bg-transparent text-[12.5px] text-on-surface outline-none placeholder:text-on-surface-variant/60"
                />
                {password && (
                    <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"} className="text-on-surface-variant">
                        {visible ? <MdVisibility size={17} /> : <MdVisibilityOff size={17} />}
                    </button>
                )}
            </label>
            {error && (
                <p className="mt-0.5 flex items-center gap-1 pl-2.5 text-[10px] text-error">
                    <MdWarning size={11} /> {error}
                </p>
            )}
        </div>
    );
}

/** Search field used by Meals and Pantry Match */
export function SearchField({ value, onChange, placeholder, trailing }: { value: string; onChange: (v: string) => void; placeholder: string; trailing?: ReactNode }) {
    return (
        <div className="flex items-center gap-1.5">
            <label className="flex h-[38px] min-w-0 flex-1 items-center gap-2 rounded-[11px] border border-outline px-2.5 text-on-surface-variant focus-within:border-2 focus-within:border-primary focus-within:px-[9px]">
                <SearchIcon />
                <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[12.5px] text-on-surface outline-none placeholder:text-on-surface-variant" />
                {value && (
                    <button type="button" onClick={() => onChange("")} aria-label="Clear">
                        <MdClear size={17} />
                    </button>
                )}
            </label>
            {trailing}
        </div>
    );
}

const SearchIcon = () => (
    <svg viewBox="0 0 24 24" width={17} height={17} fill="currentColor" aria-hidden>
        <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
    </svg>
);

/** Home section header: primary icon + ExtraBold titleLarge */
export function SectionHeader({ icon: Icon, children }: { icon: AnyIcon; children: ReactNode }) {
    return (
        <h3 className="flex items-center gap-2 px-2.5 text-[15px] font-extrabold leading-tight text-on-surface">
            <Icon size={17} className="shrink-0 text-primary" />
            <span className="min-w-0">{children}</span>
        </h3>
    );
}

/** Pushed screens: TopAppBar with a back arrow, bold title and optional subtitle */
export function BackBar({ title, subtitle, onBack, action }: { title: string; subtitle?: string; onBack: () => void; action?: ReactNode }) {
    return (
        <header className="flex min-h-12 shrink-0 items-center gap-1 bg-surface px-1">
            <button type="button" onClick={onBack} aria-label="Back" className="m3-state grid h-9 w-9 shrink-0 place-items-center rounded-full text-on-surface">
                <MdArrowBack size={20} />
            </button>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[15.5px] font-bold leading-tight">{title}</p>
                {subtitle && <p className="truncate text-[10.5px] text-on-surface-variant">{subtitle}</p>}
            </div>
            {action}
        </header>
    );
}

/** MealCard: 220dp card, 160dp image, name and area. "full" fills the width (Continue where you left off). */
export function MealCard({ meal, full = false }: { meal: Meal; full?: boolean }) {
    const { push } = useEk();
    return (
        <button
            type="button"
            onClick={() => push({ name: "details", id: meal.id })}
            className={`m3-state shrink-0 rounded-[16px] bg-surface p-2 text-left shadow-md shadow-primary/25 ${full ? "w-full" : "w-[146px]"}`}
        >
            <Img src={thumb(meal.image)} alt={meal.name} className={`w-full rounded-[13px] ${full ? "h-[120px]" : "h-[104px]"}`} />
            <p className="mt-2 truncate px-0.5 text-[13px] font-extrabold text-on-surface">{meal.name}</p>
            <p className="mt-0.5 flex items-center gap-1 px-0.5 text-[10.5px] font-medium text-on-surface-variant">
                <MdPlace size={11} className="text-primary" /> {meal.area}
            </p>
        </button>
    );
}

/** CategoryCard: pill chip with the category thumbnail in a primaryContainer circle */
export function CategoryCard({ name }: { name: string }) {
    const { push } = useEk();
    return (
        <button
            type="button"
            onClick={() => push({ name: "filtered", category: name })}
            className="m3-state flex shrink-0 items-center gap-1.5 rounded-full bg-surface-container-highest/45 p-1 pr-3 shadow-sm shadow-primary/10"
        >
            <span className="grid h-[28px] w-[28px] place-items-center rounded-full bg-primary-container p-[3px]">
                <Img src={categoryImage(name)} alt="" fit="contain" className="h-full w-full bg-transparent" />
            </span>
            <span className="text-[12px] font-semibold text-on-surface">{name}</span>
        </button>
    );
}

/** MealByAreaAnsCategoryCard: 340dp horizontal card, 100dp thumbnail, category and area */
export function AreaCard({ meal }: { meal: Meal }) {
    const { push } = useEk();
    return (
        <button
            type="button"
            onClick={() => push({ name: "details", id: meal.id })}
            className="m3-state flex w-[218px] shrink-0 items-center gap-2.5 rounded-[16px] bg-surface p-2 text-left shadow-lg shadow-primary/15"
        >
            <Img src={thumb(meal.image, "small")} alt={meal.name} className="h-[64px] w-[64px] shrink-0 rounded-[13px] shadow-sm" />
            <span className="min-w-0">
                <span className="line-clamp-2 text-[13px] font-extrabold leading-tight text-on-surface">{meal.name}</span>
                <span className="mt-1.5 flex items-center gap-1 text-[10.5px] font-bold text-primary">
                    <MdRestaurant size={11} /> {meal.category}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium text-on-surface-variant">
                    <MdPlace size={11} /> {meal.area}
                </span>
            </span>
        </button>
    );
}

/** IngredientCard: Pantry Match grid cell; turns primary when it's in the basket */
export function IngredientCard({ name }: { name: string }) {
    const { state, toggleBasket } = useEk();
    const selected = state.basket.includes(name);
    return (
        <button
            type="button"
            onClick={() => toggleBasket(name)}
            aria-pressed={selected}
            className={`m3-state flex flex-col items-center rounded-[13px] p-2.5 transition-colors duration-200 ${selected ? "bg-primary text-on-primary" : "bg-secondary-container/30 text-on-surface"}`}
        >
            <span className={`grid aspect-square w-3/5 place-items-center rounded-[11px] p-1 ${selected ? "bg-on-primary/20" : "bg-secondary-container"}`}>
                <Img src={ingredientImage(name)} alt="" fit="contain" className="h-full w-full bg-transparent" />
            </span>
            <span className="mt-2 line-clamp-2 text-center text-[12px] font-extrabold leading-tight">{name}</span>
            <span className={`mt-2 grid h-[30px] w-[30px] place-items-center rounded-[9px] ${selected ? "bg-on-primary/20 text-on-primary" : "bg-secondary-container text-on-surface-variant"}`}>
                {selected ? <MdClear size={17} /> : <MdAdd size={17} />}
            </span>
        </button>
    );
}

/** MealImageCoveredCard: 180dp image card with a dark gradient, heart, name, area and ingredient pills */
export function CoveredCard({ meal, onHeart }: { meal: Meal; onHeart?: () => void }) {
    const { state, push, toggleFavorite } = useEk();
    const favorite = state.favorites.includes(meal.id);
    return (
        <div className="@container/card relative h-[118px] shrink-0 overflow-hidden rounded-[11px]">
            <button type="button" onClick={() => push({ name: "details", id: meal.id })} className="absolute inset-0 text-left" aria-label={meal.name}>
                <Img src={thumb(meal.image)} alt="" className="h-full w-full" />
                <span className="absolute inset-0 bg-gradient-to-b from-transparent via-black/45 to-black/85" />
                <span className="absolute left-3 top-1/2 line-clamp-2 w-[70%] -translate-y-1/2 text-[17px] font-extrabold leading-tight text-white">{meal.name}</span>
            </button>
            <button
                type="button"
                onClick={onHeart ?? (() => toggleFavorite(meal.id))}
                aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={favorite}
                className="m3-state absolute right-2 top-2 grid h-[28px] w-[28px] place-items-center rounded-full bg-surface/90 text-primary"
            >
                {favorite ? <MdFavorite size={18} className="ek-pop" /> : <MdFavoriteBorder size={18} />}
            </button>
            <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-end gap-1.5">
                <span className="shrink-0 whitespace-nowrap rounded-full bg-primary/95 px-2 py-0.5 text-[10.5px] font-semibold text-on-primary">{meal.area}</span>
                <span className="min-w-0 truncate whitespace-nowrap rounded-full bg-secondary/85 px-1.5 py-0.5 text-[9.5px] font-medium text-on-secondary">{meal.ingredients.length} ingredients</span>
                {meal.ingredients.length > 3 && (
                    <span className="ml-auto hidden shrink-0 gap-0.5 rounded-full bg-surface/95 p-0.5 @min-[230px]/card:flex">
                        {meal.ingredients.slice(0, 3).map(([name]) => (
                            <Img key={name} src={ingredientImage(name)} fit="contain" className="h-[21px] w-[21px] rounded-full bg-transparent" />
                        ))}
                    </span>
                )}
            </div>
        </div>
    );
}

/** NoDataScreen: illustration in a secondaryContainer circle, bold message, subtitle, optional retry */
export function NoData({ message = "Content Not Available", subtitle = "Try adjusting your filters or search terms", icon: Icon = MdRestaurant, onRetry }: { message?: string; subtitle?: string; icon?: AnyIcon; onRetry?: () => void }) {
    return (
        <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
            <span className="ek-scale-in mb-5 grid h-[104px] w-[104px] place-items-center rounded-full bg-secondary-container/60 text-on-secondary-container">
                <Icon size={44} />
            </span>
            <p className="whitespace-pre-line text-[17px] font-bold leading-snug text-on-surface">{message}</p>
            <p className="px-4 py-2 text-[12px] text-on-surface-variant">{subtitle}</p>
            {onRetry && (
                <button type="button" onClick={onRetry} className="m3-state mt-2 flex h-[32px] items-center gap-1.5 rounded-[8px] bg-primary px-5 text-[12px] font-medium text-on-primary">
                    <MdRefresh size={14} /> Try Again
                </button>
            )}
        </div>
    );
}

/** AlertDialog inside the phone */
export function Dialog({ icon, title, text, confirm, onConfirm, onDismiss, danger = false }: { icon?: ReactNode; title: string; text: string; confirm: string; onConfirm: () => void; onDismiss: () => void; danger?: boolean }) {
    return (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/45 p-5" onClick={onDismiss}>
            <div role="dialog" aria-label={title} className="ek-dialog w-full max-w-[300px] rounded-[16px] bg-surface-container-high p-4 text-on-surface shadow-xl" onClick={(e) => e.stopPropagation()}>
                {icon && <div className="mb-2 flex justify-center">{icon}</div>}
                <p className={`text-[16px] font-bold ${icon ? "text-center" : ""}`}>{title}</p>
                <p className="mt-2 text-[12px] leading-relaxed text-on-surface-variant">{text}</p>
                <div className="mt-4 flex justify-end gap-1">
                    <button type="button" onClick={onDismiss} className="m3-state rounded-[8px] px-3 py-2 text-[12px] font-medium text-on-surface-variant">
                        Cancel
                    </button>
                    <button type="button" onClick={onConfirm} className={`m3-state rounded-[8px] px-3.5 py-2 text-[12px] font-medium ${danger ? "bg-error text-surface" : "bg-primary text-on-primary"}`}>
                        {confirm}
                    </button>
                </div>
            </div>
        </div>
    );
}

/** Mock addition: the app's light/dark switch (Home top bar, drawer, sign-in screens); the icon shows the theme it switches to */
export function ThemeToggle({ className = "" }: { className?: string }) {
    const { dark, toggleTheme } = useEk();
    const label = dark ? "Light theme" : "Dark theme";
    return (
        <button type="button" onClick={toggleTheme} aria-label={label} title={label} className={`m3-state grid h-9 w-9 shrink-0 place-items-center rounded-full text-primary ${className}`}>
            <span key={String(dark)} className="ek-pop grid place-items-center">
                {dark ? <MdLightMode size={19} /> : <MdDarkMode size={19} />}
            </span>
        </button>
    );
}
