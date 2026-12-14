import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MdArrowBack, MdCalendarToday, MdCheck, MdClear, MdFavorite, MdFavoriteBorder, MdLocationOn, MdLock, MdPhotoCamera, MdSchedule, MdStar, MdStarBorder } from "react-icons/md";
import { ICONS, type IconData, type IconName } from "./iconData.ts";
import { type Meal, rating, seatsTaken, seatsTotal, type User } from "./data.ts";
import { badgeDate, longDate, S, time } from "./strings.ts";
import { useSlk } from "./state.ts";

/*
 * The revamped design system. Warm cream surfaces, the brand crimson for actions, saffron for ratings and
 * dates, herb green for "you're in". Headings in Fraunces (font-fraunces), text in Roboto Flex. Cards are
 * white, 16–20px corners, soft warm shadows; touch targets stay ≥ 28px on the 280px-wide screen.
 */

export const SHADOW = "shadow-[0_6px_20px_-8px_rgba(91,40,20,0.25)]";
export const MEAL_GRID = "grid gap-3 medium:grid-cols-2 expanded:grid-cols-3";

/** A vector drawable from the app's res/drawable, tinted with currentColor */
export function SIcon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
    const icon: IconData = ICONS[name];
    return (
        <svg viewBox={icon.vb} className={className} aria-hidden="true">
            {icon.p.map((p, i) => (
                <path key={i} d={p.d} fill={p.nf ? "none" : "currentColor"} stroke={p.s ? "currentColor" : undefined} strokeWidth={p.s} fillRule={p.eo ? "evenodd" : undefined} />
            ))}
        </svg>
    );
}

/** Photo, or initials on the person's colour */
export function Avatar({ user, size, className = "", style }: { user: Pick<User, "nom" | "prenom" | "avatar" | "tint">; size: number; className?: string; style?: CSSProperties }) {
    const box = { width: size, height: size, ...style };
    if (user.avatar) return <img src={user.avatar} alt="" className={`shrink-0 rounded-full object-cover ${className}`} style={box} />;
    return (
        <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-fraunces font-semibold text-white ${className}`} style={{ ...box, background: user.tint, fontSize: size * 0.4 }}>
            {user.prenom[0]}
            {user.nom[0]}
        </span>
    );
}

/** Overlapping avatars of the guests already seated */
export function AvatarStack({ ids, size = 18, max = 4 }: { ids: number[]; size?: number; max?: number }) {
    const { user } = useSlk();
    const shown = ids.slice(0, max);
    return (
        <span className="flex items-center">
            {shown.map((id, i) => (
                <Avatar key={id} user={user(id)} size={size} className="ring-2 ring-white" style={{ marginInlineStart: i ? -size / 3 : 0 }} />
            ))}
            {ids.length > max && (
                <span className="grid place-items-center rounded-full bg-surface-container text-[8px] font-bold ring-2 ring-white" style={{ width: size, height: size, marginInlineStart: -size / 3 }}>
                    +{ids.length - max}
                </span>
            )}
        </span>
    );
}

type BtnVariant = "filled" | "tonal" | "outline" | "text" | "danger" | "success";
const VARIANTS: Record<BtnVariant, string> = {
    filled: "bg-primary text-on-primary shadow-[0_6px_16px_-6px_rgba(219,0,60,0.6)]",
    tonal: "bg-primary-container text-on-primary-container",
    outline: "border border-outline-variant bg-white text-on-surface",
    text: "text-primary",
    danger: "bg-error text-white",
    success: "bg-secondary text-on-secondary",
};
export function Btn({ children, onClick, variant = "filled", icon, full = false, small = false, className = "", disabled = false }: { children: ReactNode; onClick?: () => void; variant?: BtnVariant; icon?: ReactNode; full?: boolean; small?: boolean; className?: string; disabled?: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`m3-state inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold transition-transform active:scale-[0.97] disabled:opacity-40 ${small ? "h-[26px] px-3 text-[10px]" : "h-[34px] px-4 text-[11.5px]"} ${full ? "w-full" : ""} ${VARIANTS[variant]} ${className}`}
        >
            {icon}
            {children}
        </button>
    );
}

/** Round icon button: "glass" over photos, "surface" on the cream background */
export function IconBtn({ label, onClick, children, tone = "surface", className = "", pressed }: { label: string; onClick?: () => void; children: ReactNode; tone?: "glass" | "surface" | "plain"; className?: string; pressed?: boolean }) {
    const tones = { glass: "bg-white/85 text-on-surface shadow backdrop-blur", surface: "bg-white text-on-surface shadow-sm", plain: "text-on-surface" };
    return (
        <button type="button" aria-label={label} aria-pressed={pressed} onClick={onClick} className={`m3-state grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full transition-transform active:scale-90 ${tones[tone]} ${className}`}>
            {children}
        </button>
    );
}

/** Heart that saves a table */
export function SaveBtn({ id, tone = "glass", size = 30 }: { id: number; tone?: "glass" | "surface"; size?: number }) {
    const { state, toggleSaved } = useSlk();
    const saved = state.saved.includes(id);
    return (
        <IconBtn label={saved ? S.saved : S.save} pressed={saved} tone={tone} onClick={() => toggleSaved(id)} className={saved ? "text-primary!" : ""}>
            <span key={String(saved)} className={`flex ${saved ? "slk-heart" : ""}`} style={{ fontSize: size * 0.5 }}>
                {saved ? <MdFavorite /> : <MdFavoriteBorder />}
            </span>
        </IconBtn>
    );
}

interface FieldProps {
    label: string;
    value: string;
    onChange?: (v: string) => void;
    icon?: ReactNode;
    placeholder?: string;
    error?: boolean;
    errorText?: string;
    type?: string;
    readOnly?: boolean;
    trailing?: ReactNode;
    multiline?: boolean;
    className?: string;
}

/** Text field: label above, a white rounded box that glows crimson on focus */
export function Field({ label, value, onChange, icon, placeholder, error = false, errorText, type = "text", readOnly = false, trailing, multiline = false, className = "" }: FieldProps) {
    const common = {
        value,
        readOnly,
        placeholder,
        "aria-label": label,
        "aria-invalid": error || undefined,
        className: "w-full min-w-0 resize-none bg-transparent text-[11.5px] text-on-surface outline-none placeholder:text-on-surface-variant/60",
    };
    return (
        <label className={`block ${className}`}>
            {label && <span className="mb-1 block ps-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">{label}</span>}
            <span
                className={`flex gap-2 rounded-[14px] border bg-white px-3 transition-[border-color,box-shadow] focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(219,0,60,0.12)] ${error ? "border-error" : "border-outline-variant/70"} ${multiline ? "items-start py-2.5" : "h-[38px] items-center"}`}
            >
                {icon && <span className={`flex shrink-0 text-on-surface-variant ${multiline ? "mt-0.5" : ""}`}>{icon}</span>}
                {multiline ? <textarea {...common} rows={3} onChange={(e) => onChange?.(e.target.value)} className={`${common.className} leading-snug`} /> : <input {...common} type={type} onChange={(e) => onChange?.(e.target.value)} />}
                {trailing ??
                    (value && onChange && !readOnly && (
                        <button type="button" aria-label={S.clear} onClick={() => onChange("")} className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container">
                            <MdClear size={14} />
                        </button>
                    ))}
            </span>
            {error && errorText && <span className="block ps-1 pt-1 text-[9px] font-medium text-error">{errorText}</span>}
        </label>
    );
}

export function PasswordField(props: Omit<FieldProps, "type" | "icon" | "trailing">) {
    const [visible, setVisible] = useState(false);
    return (
        <Field
            {...props}
            type={visible ? "text" : "password"}
            icon={<MdLock size={15} />}
            trailing={
                <button type="button" aria-label={S.showPassword} aria-pressed={visible} onClick={() => setVisible(!visible)} className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container">
                    <SIcon name={visible ? "visibilityIcon" : "visibilityOffIcon"} className="h-[14px] w-[14px]" />
                </button>
            }
        />
    );
}

/** Chip picker, single or multiple; long lists fold after `fold` items */
export function Chips({ label, items, value, onChange, multi = false, fold, icon }: { label?: string; items: string[]; value: string | string[]; onChange: (v: string | string[]) => void; multi?: boolean; fold?: number; icon?: ReactNode }) {
    const [open, setOpen] = useState(false);
    const unique = [...new Set(items)];
    const selected = (item: string) => (Array.isArray(value) ? value.includes(item) : value === item);
    const pick = (item: string) => {
        if (multi && Array.isArray(value)) onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);
        else onChange(value === item ? "" : item);
    };
    // Selected items always stay visible when folded
    const shown = fold && !open ? unique.filter((it, i) => i < fold || selected(it)) : unique;
    return (
        <div role="group" aria-label={label}>
            {label && (
                <p className="mb-1.5 flex items-center gap-1.5 ps-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                    {icon}
                    {label}
                </p>
            )}
            <div className="flex flex-wrap gap-1.5">
                {shown.map((item) => {
                    const on = selected(item);
                    return (
                        <button
                            key={item}
                            type="button"
                            aria-pressed={on}
                            onClick={() => pick(item)}
                            className={`m3-state flex items-center gap-1 rounded-full border px-2.5 py-[5px] text-[10.5px] font-medium transition-colors ${on ? "border-primary bg-primary text-white" : "border-outline-variant bg-white text-on-surface"}`}
                        >
                            {on && <MdCheck size={11} />}
                            {item}
                        </button>
                    );
                })}
                {fold && unique.length > fold && (
                    <button type="button" onClick={() => setOpen(!open)} className="rounded-full px-2 py-[5px] text-[10.5px] font-semibold text-primary">
                        {open ? S.showLess : S.showMore(unique.length - shown.length)}
                    </button>
                )}
            </div>
        </div>
    );
}

/** − value + */
export function Stepper({ label, value, onChange, min = 1, max = 20, step = 1, suffix = "" }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
    const b = "m3-state grid h-[28px] w-[28px] place-items-center rounded-full border border-outline-variant bg-white text-[16px] font-medium disabled:opacity-30";
    return (
        <div className="flex items-center justify-between rounded-[14px] bg-white px-3 py-2 shadow-sm">
            <span className="text-[11px] font-semibold">{label}</span>
            <span className="flex items-center gap-2.5">
                <button type="button" aria-label={`− ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className={b}>
                    −
                </button>
                <span key={value} className="ek-pop min-w-[34px] text-center font-fraunces text-[16px] font-semibold" aria-live="polite">
                    {value}
                    {suffix}
                </span>
                <button type="button" aria-label={`+ ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} className={b}>
                    +
                </button>
            </span>
        </div>
    );
}

function useImagePick(onPick: (url: string) => void) {
    const ref = useRef<HTMLInputElement>(null);
    const input = (
        <input
            ref={ref}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onPick(URL.createObjectURL(file));
            }}
        />
    );
    return { input, open: () => ref.current?.click() };
}

/** Image picker: a dashed drop zone, or the picked photo with a "Change" pill; it stays in the browser */
export function ImagePicker({ value, onChange, label, round = false, className = "" }: { value: string | null; onChange: (url: string) => void; label: string; round?: boolean; className?: string }) {
    const { input, open } = useImagePick(onChange);
    return (
        <button
            type="button"
            aria-label={label}
            onClick={open}
            className={`m3-state relative grid shrink-0 place-items-center overflow-hidden border-2 border-dashed text-primary ${value ? "border-transparent" : "border-primary/35 bg-primary-container/40"} ${round ? "h-[110px] w-[110px] rounded-full" : "h-[130px] w-full rounded-[18px]"} ${className}`}
        >
            {input}
            {value ? (
                <>
                    <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <span className={`absolute flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[9px] font-semibold text-white ${round ? "bottom-2" : "bottom-2 end-2"}`}>
                        <MdPhotoCamera size={11} />
                        {S.changePhoto}
                    </span>
                </>
            ) : (
                <span className="flex flex-col items-center gap-1.5 px-3 text-center">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-sm">
                        <MdPhotoCamera size={18} />
                    </span>
                    <span className="text-[10px] font-semibold">{label}</span>
                </span>
            )}
        </button>
    );
}

/** Time / date as a field that opens the native picker */
export function DateTimeField({ kind, value, onChange }: { kind: "time" | "date"; value: string; onChange: (v: string) => void }) {
    const ref = useRef<HTMLInputElement>(null);
    const shown = !value ? "" : kind === "time" ? value : longDate(value);
    return (
        <div className="relative min-w-0 flex-1">
            <span className="mb-1 block ps-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">{kind === "time" ? S.hour : S.date}</span>
            <button
                type="button"
                onClick={() => {
                    try {
                        ref.current?.showPicker();
                    } catch {
                        ref.current?.focus();
                    }
                }}
                className="flex h-[38px] w-full items-center gap-2 rounded-[14px] border border-outline-variant/70 bg-white px-3 text-start text-[11.5px]"
            >
                {kind === "time" ? <MdSchedule size={15} className="shrink-0 text-on-surface-variant" /> : <MdCalendarToday size={14} className="shrink-0 text-on-surface-variant" />}
                <span className={`truncate ${shown ? "" : "text-on-surface-variant/60"}`}>{shown || (kind === "time" ? "20:00" : "—")}</span>
            </button>
            <input ref={ref} type={kind} value={value} onChange={(e) => onChange(e.target.value)} tabIndex={-1} aria-label={kind === "time" ? S.hour : S.date} className="pointer-events-none absolute bottom-0 start-4 h-0 w-0 opacity-0" />
        </div>
    );
}

/** Tear-off calendar badge */
export function DateBadge({ date, className = "" }: { date: string; className?: string }) {
    const [d, m] = badgeDate(date);
    return (
        <span className={`flex w-[34px] flex-col overflow-hidden rounded-[9px] bg-white text-center shadow ${className}`}>
            <span className="bg-primary py-[1px] text-[7px] font-bold tracking-wider text-white">{m}</span>
            <span className="py-[1px] font-fraunces text-[14px] font-semibold leading-tight text-on-surface">{d}</span>
        </span>
    );
}

export function Stars({ rate, size = 10, onRate }: { rate: number; size?: number; onRate?: (n: number) => void }) {
    return (
        <span className="flex" role={onRate ? "radiogroup" : "img"} aria-label={`${rate}/5`}>
            {[1, 2, 3, 4, 5].map((n) => {
                const icon = n <= rate ? <MdStar size={size} className="text-tertiary" /> : <MdStarBorder size={size} className="text-outline" />;
                return onRate ? (
                    <button key={`${n}-${n <= rate}`} type="button" role="radio" aria-checked={n === rate} aria-label={`${n}`} onClick={() => onRate(n)} className={`p-0.5 transition-transform active:scale-125 ${n <= rate ? "slk-seat" : ""}`}>
                        {icon}
                    </button>
                ) : (
                    <span key={n}>{icon}</span>
                );
            })}
        </span>
    );
}

/** ★ 4.8 (12), or "New host" */
export function RatingBadge({ id, className = "" }: { id: number; className?: string }) {
    const { state } = useSlk();
    const r = rating(state.feedbacks, id);
    return (
        <span className={`inline-flex items-center gap-0.5 text-[9.5px] font-semibold ${className}`}>
            {r ? (
                <>
                    <MdStar size={11} className="text-tertiary" />
                    {r.avg.toFixed(1)}
                    <span className="font-normal opacity-70">({r.count})</span>
                </>
            ) : (
                <span className="opacity-80">{S.newHost}</span>
            )}
        </span>
    );
}


/** "2 seats left" with a thin progress bar */
export function Seats({ meal, light = false }: { meal: Meal; light?: boolean }) {
    const taken = seatsTaken(meal);
    const total = seatsTotal(meal);
    const left = total - taken;
    return (
        <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={`truncate text-[9px] font-semibold ${left <= 1 ? (light ? "text-[#FFD08A]" : "text-tertiary") : light ? "text-white/85" : "text-on-surface-variant"}`}>{S.seatsLeft(left)}</span>
            <span className={`h-[3px] overflow-hidden rounded-full ${light ? "bg-white/30" : "bg-surface-container"}`}>
                <span className={`block h-full rounded-full ${light ? "bg-white" : "bg-primary"}`} style={{ width: `${Math.min(100, (taken / total) * 100)}%` }} />
            </span>
        </span>
    );
}

export function Cover({ meal, className = "" }: { meal: Pick<Meal, "avatar">; className?: string }) {
    return meal.avatar ? (
        <img src={meal.avatar} alt="" loading="lazy" className={`object-cover ${className}`} />
    ) : (
        <span className={`grid place-items-center bg-gradient-to-br from-primary-container to-tertiary-container text-primary ${className}`}>
            <SIcon name="platIcon" className="h-1/3 w-1/3" />
        </span>
    );
}

/** Featured table: big photo, date badge, heart, title, host and seats */
export function TableCard({ meal, className = "", style }: { meal: Meal; className?: string; style?: CSSProperties }) {
    const { push, user } = useSlk();
    const host = user(meal.iduser);
    return (
        <div className={`relative shrink-0 overflow-hidden rounded-[20px] bg-white ${SHADOW} ${className}`} style={style}>
            <button type="button" onClick={() => push({ name: "details", id: meal.id })} className="m3-state block w-full text-start">
                <span className="relative block h-[118px]">
                    <Cover meal={meal} className="absolute inset-0 h-full w-full" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                    <DateBadge date={meal.date} className="absolute start-2.5 top-2.5" />
                    <span className="absolute bottom-2 start-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-on-surface backdrop-blur">
                        {meal.prix} € <span className="font-medium text-on-surface-variant">{S.perGuest}</span>
                    </span>
                    <span className="absolute bottom-2 end-2.5 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-semibold text-white backdrop-blur">{meal.theme}</span>
                </span>
                <span className="block p-2.5 pt-2">
                    <span className="block truncate font-fraunces text-[14.5px] font-semibold leading-tight">{meal.type}</span>
                    <span className="mt-0.5 flex items-center gap-0.5 truncate text-[9.5px] text-on-surface-variant">
                        <MdLocationOn size={11} className="shrink-0" />
                        <span className="truncate">
                            {meal.localisation} · {time(meal.heure)}
                        </span>
                    </span>
                    <span className="mt-2 flex items-center gap-2">
                        <Avatar user={host} size={22} />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-[9.5px] font-semibold">{host.prenom}</span>
                            <RatingBadge id={host.id} className="text-on-surface-variant" />
                        </span>
                        <AvatarStack ids={meal.guests} size={18} max={3} />
                    </span>
                    <span className="mt-2 flex">
                        <Seats meal={meal} />
                    </span>
                </span>
            </button>
            <span className="absolute end-2 top-2">
                <SaveBtn id={meal.id} />
            </span>
        </div>
    );
}

/** Compact table row: square photo, then the details */
export function TableRow({ meal, className = "", style }: { meal: Meal; className?: string; style?: CSSProperties }) {
    const { push, user } = useSlk();
    const host = user(meal.iduser);
    return (
        <div className={`relative flex overflow-hidden rounded-[18px] bg-white ${SHADOW} ${className}`} style={style}>
            <button type="button" onClick={() => push({ name: "details", id: meal.id })} className="m3-state flex min-w-0 flex-1 gap-2.5 p-2 text-start">
                <span className="relative h-[80px] w-[76px] shrink-0 overflow-hidden rounded-[14px]">
                    <Cover meal={meal} className="h-full w-full" />
                    <DateBadge date={meal.date} className="absolute start-1.5 top-1.5 origin-top-left scale-90" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col py-0.5">
                    <span className="truncate pe-6 text-[8.5px] font-bold uppercase tracking-[0.08em] text-primary">
                        {meal.theme} · {meal.genrenourriture}
                    </span>
                    <span className="line-clamp-1 pe-5 font-fraunces text-[13.5px] font-semibold leading-tight">{meal.type}</span>
                    <span className="mt-0.5 truncate text-[9.5px] text-on-surface-variant">
                        {longDate(meal.date)} · {time(meal.heure)} · {meal.localisation}
                    </span>
                    <span className="mt-auto flex items-center gap-1.5 pt-1.5">
                        <Avatar user={host} size={16} />
                        <span className={`flex-1 truncate text-[9px] font-semibold ${seatsTotal(meal) - seatsTaken(meal) <= 1 ? "text-tertiary" : "text-on-surface-variant"}`}>{S.leftShort(seatsTotal(meal) - seatsTaken(meal))}</span>
                        <span className="text-[11px] font-bold">{meal.prix} €</span>
                    </span>
                </span>
            </button>
            <span className="absolute end-1.5 top-1.5">
                <SaveBtn id={meal.id} tone="surface" size={26} />
            </span>
        </div>
    );
}

/** Section heading in the serif, with an optional action */
export function Section({ title, sub, action, onAction, children, className = "" }: { title: string; sub?: string; action?: string; onAction?: () => void; children: ReactNode; className?: string }) {
    return (
        <section className={`py-2 ${className}`}>
            <div className="mb-2 flex items-end justify-between gap-2 px-4">
                <div className="min-w-0">
                    <h2 className="font-fraunces text-[16px] font-semibold leading-tight">{title}</h2>
                    {sub && <p className="text-[9.5px] text-on-surface-variant">{sub}</p>}
                </div>
                {action && (
                    <button type="button" onClick={onAction} className="shrink-0 text-[10px] font-semibold text-primary">
                        {action}
                    </button>
                )}
            </div>
            {children}
        </section>
    );
}

/** Pushed screen header: back, serif title, optional action */
export function PageBar({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
    const { back } = useSlk();
    return (
        <div className="flex shrink-0 items-center gap-2.5 px-3 pb-2 pt-1.5">
            <IconBtn label={S.back} onClick={back}>
                <MdArrowBack size={16} />
            </IconBtn>
            <div className="min-w-0 flex-1">
                <h1 className="truncate font-fraunces text-[17px] font-semibold leading-tight">{title}</h1>
                {subtitle && <p className="truncate text-[9.5px] text-on-surface-variant">{subtitle}</p>}
            </div>
            {action}
        </div>
    );
}

/** Empty state: icon in a warm circle, a title and a hint */
export function EmptyState({ icon, title, text, action, className = "" }: { icon: IconName; title: string; text?: string; action?: ReactNode; className?: string }) {
    return (
        <div className={`ek-fade-in flex flex-col items-center justify-center gap-2 px-6 py-8 text-center ${className}`}>
            <span className="relative mb-1 grid h-[76px] w-[76px] place-items-center rounded-full bg-primary-container text-primary">
                <SIcon name={icon} className="h-9 w-9" />
                <span className="absolute -end-1 top-1 h-3 w-3 rounded-full bg-tertiary-container" />
                <span className="absolute -start-2 bottom-3 h-2 w-2 rounded-full bg-secondary-container" />
            </span>
            <p className="font-fraunces text-[14px] font-semibold">{title}</p>
            {text && <p className="text-[10.5px] leading-snug text-on-surface-variant">{text}</p>}
            {action}
        </div>
    );
}

/** Confirm dialog */
export function AlertDialog() {
    const { state, set } = useSlk();
    const d = state.dialog;
    if (!d) return null;
    const close = () => set({ dialog: null });
    return (
        <div className="ek-scrim absolute inset-0 z-40 grid place-items-center bg-[#2b1b1f]/45 p-6" onClick={close}>
            <div role="alertdialog" aria-label={d.title} className="ek-dialog w-full max-w-[280px] rounded-[24px] bg-surface p-5 text-center text-on-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <p className="font-fraunces text-[17px] font-semibold">{d.title}</p>
                <p className="mt-2 whitespace-pre-line text-[11px] leading-snug text-on-surface-variant">{d.message}</p>
                <div className="mt-5 flex gap-2">
                    {d.dismiss && (
                        <Btn variant="outline" full className="flex-1" onClick={close}>
                            {d.dismiss}
                        </Btn>
                    )}
                    <Btn
                        variant={d.danger ? "danger" : "filled"}
                        full
                        className="flex-1"
                        onClick={() => {
                            close();
                            d.onConfirm?.();
                        }}
                    >
                        {d.confirm}
                    </Btn>
                </div>
            </div>
        </div>
    );
}

/** A plate with steam, as the loading indicator */
export function LoadingDialog() {
    const { state } = useSlk();
    if (!state.loading) return null;
    return (
        <div className="ek-scrim absolute inset-0 z-50 grid place-items-center bg-[#2b1b1f]/30" role="status" aria-label="Loading">
            <div className="ek-pop grid h-[72px] w-[72px] place-items-center rounded-[22px] bg-white shadow-xl">
                <PlateIcon className="h-11 w-11" />
            </div>
        </div>
    );
}

/** A plate with three curls of steam */
export function PlateIcon({ className = "", steam = true }: { className?: string; steam?: boolean }) {
    return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
            {steam &&
                [17, 24, 31].map((x, i) => (
                    <g key={x} className="slk-steam" style={{ animationDelay: `${i * 0.45}s` }}>
                        <path d={`M${x} 24c-2.5-2.5 2.5-4.5 0-7.5s2.5-4.5 0-7.5`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="text-tertiary" />
                    </g>
                ))}
            <ellipse cx="24" cy="35" rx="20" ry="6.5" className="fill-primary-container" />
            <ellipse cx="24" cy="33.5" rx="13" ry="3.8" className="fill-primary" />
        </svg>
    );
}

/** Snackbar-style toast */
export function Toast() {
    const { state, set } = useSlk();
    const toast = state.toast;
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => set({ toast: null }), 2400);
        return () => clearTimeout(timer);
    }, [toast, set]);
    if (!toast) return null;
    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-[86px] z-[60] flex justify-center px-5">
            <p key={toast.key} role="status" className="ek-rise flex max-w-full items-center gap-2 rounded-[14px] bg-inverse-surface px-3.5 py-2.5 text-[10.5px] font-medium text-inverse-on-surface shadow-xl">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-tertiary" />
                {toast.text}
            </p>
        </div>
    );
}

const CONFETTI = ["#DB003C", "#E8962A", "#2F7A57", "#FFD08A", "#FF7A9A", "#6B4EAA"];
/** Full-screen "it worked" moment: confetti burst, a plate, the message */
export function Celebrate() {
    const { state, set } = useSlk();
    const c = state.celebrate;
    if (!c) return null;
    const close = () => set({ celebrate: null });
    return (
        <div className="ek-scrim absolute inset-0 z-50 grid place-items-center bg-[#2b1b1f]/55 p-6" onClick={close}>
            <div role="dialog" aria-label={c.title} className="ek-dialog relative w-full max-w-[290px] rounded-[28px] bg-surface px-5 pb-5 pt-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <span className="pointer-events-none absolute left-1/2 top-[66px]" aria-hidden="true">
                    {Array.from({ length: 22 }, (_, i) => {
                        const a = (i / 22) * Math.PI * 2;
                        const r = 70 + (i % 4) * 22;
                        return (
                            <span
                                key={`${c.key}-${i}`}
                                className="slk-confetti absolute block h-2 w-1.5 rounded-[2px]"
                                style={{ background: CONFETTI[i % CONFETTI.length], "--dx": `${Math.cos(a) * r}px`, "--dy": `${Math.sin(a) * r + 30}px`, "--r": `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`, animationDelay: `${(i % 5) * 30}ms` } as CSSProperties}
                            />
                        );
                    })}
                </span>
                <span className="ek-pop mx-auto grid h-[78px] w-[78px] place-items-center rounded-full bg-primary-container">
                    <PlateIcon className="h-14 w-14" />
                </span>
                <p className="mt-4 font-fraunces text-[21px] font-semibold leading-tight">{c.title}</p>
                <p className="mt-2 text-[11px] leading-snug text-on-surface-variant">{c.text}</p>
                <Btn full className="mt-5" onClick={close}>
                    {S.ok}
                </Btn>
            </div>
        </div>
    );
}

/** Bottom sheet with a grabber */
export function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
    const { overlays } = useSlk();
    const sheet = (
        <div className="ek-scrim absolute inset-0 z-30 flex items-end justify-center bg-[#2b1b1f]/40" onClick={onClose}>
            <div role="dialog" aria-label={label} className="ek-sheet max-h-[92%] w-full max-w-[440px] overflow-y-auto rounded-t-[26px] bg-surface p-4 pt-2.5" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-center pb-3">
                    <span className="h-1 w-8 rounded-full bg-outline-variant" />
                </div>
                {children}
            </div>
        </div>
    );
    // Portalled to the app's root: opened from inside a scroller, an absolute sheet would only cover that scroller
    return overlays ? createPortal(sheet, overlays) : sheet;
}

/** Icon in a tinted square, for info rows and settings */
export function TintIcon({ children, tone = "primary" }: { children: ReactNode; tone?: "primary" | "tertiary" | "secondary" }) {
    const tones = { primary: "bg-primary-container text-primary", tertiary: "bg-tertiary-container text-on-tertiary-container", secondary: "bg-secondary-container text-secondary" };
    return <span className={`grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[10px] ${tones[tone]}`}>{children}</span>;
}
