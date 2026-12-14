import { type ReactNode, useMemo, useState } from "react";
import type { IconType } from "react-icons";
import { MdAdd, MdArrowBack, MdBookmark, MdChat, MdCheckCircle, MdChevronRight, MdEdit, MdEventSeat, MdLock, MdLogout, MdPersonAdd, MdRestaurantMenu, MdSearch, MdStar, MdTune, MdVerified } from "react-icons/md";
import { Avatar, EmptyState, Field, PageBar, PlateIcon, RatingBadge, SHADOW, Section, SIcon, TableCard, TableRow, TintIcon } from "./components.tsx";
import { CITIES, matchesFilter, matchesSearch, ME, type Notification, OPTIONS, rating, THEMES } from "./data.ts";
import type { IconName } from "./iconData.ts";
import { S } from "./strings.ts";
import { type Tab, useSlk } from "./state.ts";

/** Main: one of four tabs over a floating bottom bar with the raised "Host" button */
export function MainScreen() {
    const { state, me, set, push, toast } = useSlk();
    const organise = () => (me.Hasdetails ? push({ name: "organize" }) : toast(S.advancedProfMsg));
    return (
        // On tablets the bottom bar becomes a navigation rail on the left, so landscape keeps its height for content
        <div className="relative flex h-full flex-col bg-surface expanded:flex-row">
            <div key={state.tab} className="m3-fade-through relative min-h-0 flex-1 overflow-y-auto pb-4 expanded:min-w-0">
                {state.tab === "Home" ? <HomeTab onHost={organise} /> : state.tab === "Repas" ? <TablesTab /> : state.tab === "Notifications" ? <ActivityTab /> : <AccountTab />}
            </div>
            {!me.verified && !state.snackDismissed && (
                <div className="ek-rise absolute inset-x-3 bottom-[74px] z-10 flex expanded:bottom-3 expanded:start-[86px] expanded:mx-auto expanded:max-w-[420px] items-center gap-2 rounded-[14px] bg-inverse-surface px-3 py-2 text-[10.5px] text-inverse-on-surface shadow-lg">
                    <span className="flex-1">{S.completeProfile}</span>
                    <button type="button" onClick={() => set({ snackDismissed: true })} className="font-semibold text-tertiary">
                        {S.ok}
                    </button>
                </div>
            )}
            <BottomNav onHost={organise} />
        </div>
    );
}

function BottomNav({ onHost }: { onHost: () => void }) {
    const { state, set } = useSlk();
    const unread = state.notifications.some((n) => n.unread);
    const item = (tab: Tab, icon: IconName, label: string, dot = false) => {
        const on = state.tab === tab;
        return (
            <button type="button" aria-label={label} aria-current={on ? "page" : undefined} onClick={() => set({ tab })} className="relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 expanded:h-[50px] expanded:w-full expanded:flex-none">
                <span className={`relative grid h-[24px] w-[42px] place-items-center rounded-full transition-colors duration-300 ${on ? "bg-primary-container text-primary" : "text-on-surface-variant"}`}>
                    <SIcon name={icon} className="h-[15px] w-[15px]" />
                    {dot && <span className="absolute end-2.5 top-0.5 h-[7px] w-[7px] rounded-full bg-primary ring-2 ring-white" />}
                </span>
                <span className={`text-[8.5px] font-semibold transition-colors ${on ? "text-primary" : "text-on-surface-variant"}`}>{label}</span>
            </button>
        );
    };
    return (
        // Docked under the content (not floating over it), so cards never slide behind it and blend in
        <nav className="relative z-20 shrink-0 bg-surface px-3 pb-2.5 pt-3 shadow-[0_-10px_18px_-12px_rgba(91,40,20,0.35)] expanded:order-first expanded:flex expanded:px-2.5 expanded:py-2.5 expanded:shadow-[10px_0_18px_-12px_rgba(91,40,20,0.35)]">
            <div className="mx-auto flex h-[52px] max-w-[440px] items-center rounded-[22px] bg-white px-1 shadow-[0_4px_14px_-4px_rgba(91,40,20,0.3)] ring-1 ring-outline-variant/70 expanded:h-full expanded:w-[62px] expanded:flex-col expanded:justify-start expanded:gap-1 expanded:px-0 expanded:py-2">
                {item("Home", "homeIcon", S.home)}
                {item("Repas", "platIcon", S.tables)}
                <div className="flex flex-1 justify-center expanded:order-first expanded:mb-2 expanded:flex-none">
                    <button type="button" aria-label={S.host} onClick={onHost} className="m3-state -mt-6 grid expanded:mt-0 h-[46px] w-[46px] place-items-center rounded-full bg-primary text-white shadow-[0_8px_18px_-4px_rgba(219,0,60,0.7)] ring-4 ring-surface transition-transform active:scale-90">
                        <MdAdd size={24} />
                    </button>
                </div>
                {item("Notifications", "notification", S.notifications, unread)}
                {item("Parametres", "settingsIcon", S.settings)}
            </div>
        </nav>
    );
}

/** Home: greeting, search, occasion chips, the week's tables, hosts, a host invitation, themes, cities */
function HomeTab({ onHost }: { onHost: () => void }) {
    const { state, me, push, set, user } = useSlk();
    const [q, setQ] = useState("");
    const [mood, setMood] = useState("");
    const upcoming = useMemo(() => [...state.meals].sort((a, b) => a.date.localeCompare(b.date)), [state.meals]);
    const moods = OPTIONS.themes.filter((t) => state.meals.some((m) => m.theme === t));
    const featured = upcoming.filter((m) => !mood || m.theme === mood);
    const hosts = state.users.filter((u) => u.id !== ME && state.meals.some((m) => m.iduser === u.id));
    return (
        <div className="pt-1">
            <header className="flex items-center gap-3 px-4 pb-3 pt-1">
                <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] text-on-surface-variant">
                        {S.greeting(new Date().getHours())}, <span className="font-semibold text-on-surface">{me.prenom}</span>
                    </p>
                    <h1 className="font-fraunces text-[19px] font-semibold leading-[1.1]">{S.homeQuestion}</h1>
                </div>
                <button type="button" aria-label={S.settings} onClick={() => set({ tab: "Parametres" })} className="rounded-full ring-2 ring-primary/25 ring-offset-2 ring-offset-surface">
                    <Avatar user={me} size={34} />
                </button>
            </header>
            <form
                className="mx-4 flex h-[40px] items-center gap-2 rounded-full bg-white pe-1.5 ps-3.5 shadow-sm ring-1 ring-outline-variant/60 focus-within:ring-2 focus-within:ring-primary"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (q.trim()) push({ name: "category", filter: q.trim() });
                }}
            >
                <MdSearch size={16} className="shrink-0 text-on-surface-variant" />
                <input value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" aria-label={S.searchLabel} placeholder={S.searchPlaceholder} className="h-full min-w-0 flex-1 bg-transparent text-[11px] outline-none placeholder:text-on-surface-variant/70" />
                <button type="submit" aria-label={S.searchLabel} className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-full bg-primary text-white">
                    <MdTune size={14} />
                </button>
            </form>

            <Section title={S.featured} action={S.seeAll} onAction={() => set({ tab: "Repas" })} className="mt-2">
                <div className="mb-2.5 flex gap-1.5 overflow-x-auto px-4">
                    {["", ...moods].map((m) => (
                        <button key={m || "all"} type="button" aria-pressed={mood === m} onClick={() => setMood(m)} className={`shrink-0 rounded-full px-3 py-[5px] text-[10.5px] font-semibold transition-colors ${mood === m ? "bg-on-surface text-surface" : "bg-white text-on-surface ring-1 ring-outline-variant/70"}`}>
                            {m || S.all}
                        </button>
                    ))}
                </div>
                <div key={mood} className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 scroll-px-4">
                    {featured.map((m, i) => (
                        <TableCard key={m.id} meal={m} className="ek-rise w-[78%] snap-start medium:w-[46%] expanded:w-[31%]" style={{ animationDelay: `${i * 60}ms` }} />
                    ))}
                </div>
            </Section>

            <Section title={S.hosts}>
                <div className="flex gap-3 overflow-x-auto px-4 pb-1">
                    {hosts.map((h) => (
                        <button key={h.id} type="button" onClick={() => push({ name: "userProfile", id: h.id })} className="flex w-[64px] shrink-0 flex-col items-center gap-1">
                            <span className="rounded-full bg-gradient-to-tr from-primary to-tertiary p-[2px]">
                                <Avatar user={h} size={50} className="ring-2 ring-surface" />
                            </span>
                            <span className="w-full truncate text-center text-[10px] font-semibold">{h.prenom}</span>
                            <RatingBadge id={h.id} className="-mt-0.5 text-on-surface-variant" />
                        </button>
                    ))}
                </div>
            </Section>

            <div className="relative mx-4 my-3 overflow-hidden rounded-[22px] bg-primary p-4 text-white">
                <div className="absolute -end-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
                <div className="absolute -bottom-10 end-10 h-20 w-20 rounded-full bg-black/10" />
                <span className="slk-sway absolute end-3 top-3 grid h-[52px] w-[52px] place-items-center rounded-full bg-white shadow-lg">
                    <PlateIcon className="h-10 w-10" />
                </span>
                <p className="relative max-w-[70%] font-fraunces text-[16px] font-semibold leading-tight">{S.hostCta}</p>
                <p className="relative mt-1.5 max-w-[82%] text-[10px] leading-snug text-white/85">{S.hostCtaText}</p>
                <button type="button" onClick={onHost} className="m3-state relative mt-3 rounded-full bg-white px-3.5 py-1.5 text-[10.5px] font-bold text-primary">
                    {S.hostCtaButton}
                </button>
            </div>

            <Section title={S.themes} sub={S.themesSub}>
                <div className="flex gap-2.5 overflow-x-auto px-4 pb-1">
                    {THEMES.map((t) => (
                        <button key={t.name} type="button" onClick={() => push({ name: "category", filter: t.name })} className="m3-state relative h-[128px] w-[96px] shrink-0 overflow-hidden rounded-[18px] text-start">
                            <img src={t.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                            <span className="absolute inset-x-2 bottom-2 font-fraunces text-[13px] font-semibold leading-tight text-white">{t.name}</span>
                        </button>
                    ))}
                </div>
            </Section>

            <Section title={S.cities}>
                <div className="grid grid-cols-2 gap-2.5 px-4 medium:grid-cols-3">
                    {CITIES.map((c, i) => {
                        const n = state.meals.filter((m) => matchesFilter(m, c.name)).length;
                        const first = state.meals.find((m) => matchesFilter(m, c.name));
                        return (
                            <button key={c.name} type="button" onClick={() => push({ name: "category", filter: c.name })} className={`m3-state relative overflow-hidden rounded-[20px] text-start ${i === 0 ? "col-span-2 h-[120px] medium:col-span-1 medium:h-[150px]" : "h-[150px]"}`}>
                                <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                                <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                                <span className="absolute inset-x-3 bottom-2.5 text-white">
                                    <span className="block font-fraunces text-[18px] font-semibold leading-tight">{c.name}</span>
                                    <span className="flex items-center gap-1.5 text-[9.5px] font-medium text-white/85">
                                        {S.tablesCount(n)}
                                        {first && <Avatar user={user(first.iduser)} size={14} className="ring-1 ring-white" />}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Section>
        </div>
    );
}

/** Tables: search with live filtering and diet chips, then the list */
function TablesTab() {
    const { state } = useSlk();
    const [q, setQ] = useState("");
    const [diet, setDiet] = useState("");
    const meals = state.meals.filter((m) => matchesSearch(m, q) && (!diet || m.genrenourriture === diet)).sort((a, b) => a.date.localeCompare(b.date));
    return (
        <div className="px-4 pt-1">
            <h1 className="font-fraunces text-[22px] font-semibold">{S.tables}</h1>
            <p className="-mt-0.5 mb-2.5 text-[10px] text-on-surface-variant">{S.tablesCount(meals.length)}</p>
            <Field label="" value={q} onChange={setQ} placeholder={S.searchPlaceholder} icon={<MdSearch size={16} />} />
            <div className="-mx-4 mt-2.5 overflow-x-auto px-4 pb-1">
                <div className="flex w-max gap-1.5">
                    {["", ...OPTIONS.foodPrefs.filter((f) => f !== "Autre")].map((f) => (
                        <button key={f || "all"} type="button" aria-pressed={diet === f} onClick={() => setDiet(f)} className={`rounded-full px-3 py-[5px] text-[10.5px] font-semibold transition-colors ${diet === f ? "bg-on-surface text-surface" : "bg-white ring-1 ring-outline-variant/70"}`}>
                            {f || S.all}
                        </button>
                    ))}
                </div>
            </div>
            {meals.length === 0 ? (
                <EmptyState icon={q || diet ? "noMeals" : "noFood"} title={q || diet ? S.noElementFound : S.noMeals} text={S.noMealsHint} />
            ) : (
                <div key={q + diet} className="mt-2 grid gap-2.5 medium:grid-cols-2">
                    {meals.map((m, i) => (
                        <TableRow key={m.id} meal={m} className="ek-rise" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }} />
                    ))}
                </div>
            )}
        </div>
    );
}

const KIND: Record<Notification["kind"], [IconType, string]> = {
    request: [MdPersonAdd, "bg-primary"],
    accepted: [MdCheckCircle, "bg-secondary"],
    message: [MdChat, "bg-[#6B4EAA]"],
    review: [MdStar, "bg-tertiary"],
};

/** Activity: notifications grouped New / Earlier, each with its kind */
function ActivityTab() {
    const { state, user, push, update } = useSlk();
    if (state.notifications.length === 0) return <EmptyState icon="noNotifications" title={S.noNotifications} />;
    const list = [...state.notifications].reverse();
    const open = (n: Notification) => {
        update((s) => ({ ...s, notifications: s.notifications.map((x) => (x.id === n.id ? { ...x, unread: false } : x)) }));
        if (n.kind === "request") push({ name: "profile", tab: "invitations" });
        else if (n.kind === "accepted") push({ name: "profile", tab: "reservations" });
        else push({ name: "userProfile", id: n.from });
    };
    const group = (title: string, items: Notification[]) =>
        items.length > 0 && (
            <div className="mb-3">
                <p className="mb-1.5 px-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-on-surface-variant">{title}</p>
                <div className={`overflow-hidden rounded-[20px] bg-white ${SHADOW}`}>
                    {items.map((n, i) => {
                        const from = user(n.from);
                        const [Icon, bg] = KIND[n.kind];
                        return (
                            <button key={n.id} type="button" onClick={() => open(n)} className={`ek-rise m3-state flex w-full items-start gap-2.5 p-3 text-start ${i ? "border-t border-outline-variant/50" : ""} ${n.unread ? "bg-primary-container/35" : ""}`} style={{ animationDelay: `${i * 50}ms` }}>
                                <span className="relative">
                                    <Avatar user={from} size={36} />
                                    <span className={`absolute -bottom-0.5 -end-0.5 grid h-[16px] w-[16px] place-items-center rounded-full text-white ring-2 ring-white ${bg}`}>
                                        <Icon size={9} />
                                    </span>
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="line-clamp-3 text-[10.5px] leading-snug">
                                        <b className="font-semibold">
                                            {from.prenom} {from.nom}
                                        </b>{" "}
                                        {n.motif}
                                    </span>
                                    <span className="mt-0.5 block text-[9px] text-on-surface-variant">{n.when}</span>
                                </span>
                                {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    return (
        <div className="mx-auto max-w-[560px] px-4 pt-1">
            <h1 className="mb-3 font-fraunces text-[22px] font-semibold">{S.notifications}</h1>
            {group(S.newLabel, list.filter((n) => n.unread))}
            {group(S.earlier, list.filter((n) => !n.unread))}
        </div>
    );
}

/** Account: profile card with stats, then grouped rows */
function AccountTab() {
    const { state, me, push, replace, dialog } = useSlk();
    const hosted = state.meals.filter((m) => m.iduser === ME).length;
    const joined = state.reservations.filter((r) => r.status === "Accepted").length;
    const r = rating(state.feedbacks, ME);
    const row = (Icon: IconType, title: string, onClick: () => void, tone: "primary" | "tertiary" | "secondary" = "primary", trailing?: ReactNode) => (
        <button type="button" onClick={onClick} className="m3-state flex w-full items-center gap-3 px-3 py-2.5 text-start">
            <TintIcon tone={tone}>
                <Icon size={15} />
            </TintIcon>
            <span className="flex-1 truncate text-[11px] font-medium">{title}</span>
            {trailing}
            <MdChevronRight size={18} className="text-on-surface-variant" />
        </button>
    );
    const group = (title: string, rows: ReactNode) => (
        <div className="mt-4">
            <p className="mb-1.5 px-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-on-surface-variant">{title}</p>
            <div className={`divide-y divide-outline-variant/50 overflow-hidden rounded-[20px] bg-white ${SHADOW}`}>{rows}</div>
        </div>
    );
    const stat = (value: ReactNode, label: string) => (
        <div className="flex-1 text-center">
            <p className="font-fraunces text-[17px] font-semibold leading-tight">{value}</p>
            <p className="text-[9px] text-white/80">{label}</p>
        </div>
    );
    return (
        <div className="mx-auto max-w-[560px] px-4 pt-1">
            <h1 className="mb-3 font-fraunces text-[22px] font-semibold">{S.settings}</h1>
            <button type="button" onClick={() => push({ name: "profile" })} className="ek-rise m3-state relative block w-full overflow-hidden rounded-[22px] bg-primary p-3.5 text-start text-white">
                <span className="absolute -end-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
                <span className="relative flex items-center gap-3">
                    <Avatar user={me} size={48} className="ring-2 ring-white/70" />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-fraunces text-[16px] font-semibold">
                            {me.prenom} {me.nom}
                        </span>
                        <span className="flex items-center gap-1 text-[9.5px] text-white/85">
                            {me.verified && <MdVerified size={11} />}
                            {me.verified ? S.verified : S.notVerified}
                        </span>
                    </span>
                    <MdChevronRight size={20} className="text-white/85" />
                </span>
                <span className="relative mt-3.5 flex rounded-[14px] bg-black/15 py-2">
                    {stat(hosted, S.hosted)}
                    {stat(joined, S.joined)}
                    {stat(
                        <span className="inline-flex items-center gap-0.5">
                            {r ? r.avg.toFixed(1) : "–"}
                            <MdStar size={13} className="text-[#FFD08A]" />
                        </span>,
                        S.reviews,
                    )}
                </span>
            </button>
            {group(
                S.activitySection,
                <>
                    {row(MdRestaurantMenu, S.myOffers, () => push({ name: "profile", tab: "offers" }), "tertiary")}
                    {row(MdEventSeat, S.myReservations, () => push({ name: "profile", tab: "reservations" }), "tertiary")}
                    {row(MdBookmark, S.savedTables, () => push({ name: "saved" }), "tertiary", <span className="rounded-full bg-primary-container px-1.5 text-[9px] font-bold text-primary">{state.saved.length}</span>)}
                </>,
            )}
            {group(
                S.accountSection,
                <>
                    {row(MdEdit, S.editProfile, () => push({ name: "editProfile" }))}
                    {row(MdTune, S.updateAdvanced, () => push({ name: "advanced" }))}
                    {row(MdLock, S.updatePassword, () => push({ name: "updatePassword" }))}
                    {row(MdLogout, S.disconnect, () => dialog({ title: S.disconnect, message: S.logoutMessage, confirm: S.yes, dismiss: S.no, danger: true, onConfirm: () => replace({ name: "signin" }) }), "secondary")}
                </>,
            )}
            <div className="h-2" />
        </div>
    );
}

/** Saved tables (revamp): the hearted tables */
export function SavedScreen() {
    const { state } = useSlk();
    const meals = state.meals.filter((m) => state.saved.includes(m.id));
    return <ListScreen title={S.savedTables} meals={meals} />;
}

/** Tables for a city, theme or search */
export function CategoryScreen({ filter }: { filter: string }) {
    const { state } = useSlk();
    const meals = state.meals.filter((m) => matchesFilter(m, filter) || matchesSearch(m, filter));
    const image = [...CITIES, ...THEMES].find((c) => c.name === filter)?.image;
    return <ListScreen title={`${S.mealFor} ${filter}`} meals={meals} image={image} />;
}

function ListScreen({ title, meals, image }: { title: string; meals: ReturnType<typeof useSlk>["state"]["meals"]; image?: string }) {
    const { back } = useSlk();
    return (
        <div className="flex h-full flex-col bg-surface">
            {image ? (
                <div className="relative h-[130px] shrink-0 overflow-hidden">
                    <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-black/20 to-black/30" />
                    <button type="button" aria-label={S.back} onClick={back} className="m3-state absolute start-3 top-2 grid h-[30px] w-[30px] place-items-center rounded-full bg-white/85 shadow">
                        <MdArrowBack size={16} />
                    </button>
                    <div className="absolute inset-x-4 bottom-2">
                        <h1 className="font-fraunces text-[20px] font-semibold leading-tight">{title}</h1>
                        <p className="text-[10px] text-on-surface-variant">{S.tablesCount(meals.length)}</p>
                    </div>
                </div>
            ) : (
                <PageBar title={title} subtitle={S.tablesCount(meals.length)} />
            )}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-2">
                {meals.length === 0 ? (
                    <EmptyState icon="noFood" title={S.noMeals} text={S.noMealsHint} />
                ) : (
                    <div className="grid gap-2.5 medium:grid-cols-2">
                        {meals.map((m, i) => (
                            <TableRow key={m.id} meal={m} className="ek-rise" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
