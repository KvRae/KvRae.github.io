import { useState } from "react";
import {
    MdAdd,
    MdApartment,
    MdArrowBack,
    MdBookmarkBorder,
    MdClose,
    MdDirections,
    MdDragIndicator,
    MdExpandLess,
    MdHistory,
    MdDarkMode,
    MdLayers,
    MdLightMode,
    MdMyLocation,
    MdOutlineLocationOn,
    MdPerson,
    MdRemove,
    MdSearch,
    MdSwapVert,
} from "react-icons/md";
import { Btn, IconBtn, PoiBadge } from "./components.tsx";
import { FLOORS, PLACES, POI_BY_ID, poiColor, poiIcon } from "./data.ts";
import { placeName } from "./route.ts";
import { clampZoom, legEnds, type Sheet, useMine, ZOOM_RANGE } from "./state.ts";
import { S } from "./strings.ts";

const BAR = "flex h-[46px] items-center gap-1 rounded-full bg-surface-container-high/95 px-1.5 text-on-surface shadow-[0_3px_10px_rgba(0,0,0,0.3)] backdrop-blur";

/** "Find Location": the search bar with its dropdown of places */
export function SearchBar() {
    const { state, set, openPoi, wide } = useMine();
    const q = state.query.trim().toLowerCase();
    const results = PLACES.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    return (
        <div className={`absolute left-3 top-3 z-30 ${wide ? "w-[290px]" : "right-3"}`} onClick={(e) => e.stopPropagation()}>
            <div className={BAR}>
                <MdSearch className="ml-2 shrink-0 text-[20px] text-on-surface-variant" />
                <input
                    value={state.query}
                    placeholder={S.findLocation}
                    onFocus={() => set({ searching: true, sheet: null })}
                    onChange={(e) => set({ query: e.target.value, searching: true })}
                    className="min-w-0 flex-1 bg-transparent px-1.5 text-[13.5px] outline-none placeholder:text-on-surface-variant/80"
                />
                {(state.query || state.searching) && (
                    <IconBtn label={S.clear} onClick={() => set({ query: "", searching: false })}>
                        <MdClose className="text-[19px]" />
                    </IconBtn>
                )}
                {!state.query && !state.searching && (
                    <IconBtn label={state.theme === "dark" ? S.themeLight : S.themeDark} onClick={() => set({ theme: state.theme === "dark" ? "light" : "dark" })}>
                        <span key={state.theme} className="ek-pop">
                            {state.theme === "dark" ? <MdLightMode className="text-[19px]" /> : <MdDarkMode className="text-[19px]" />}
                        </span>
                    </IconBtn>
                )}
            </div>
            {state.searching && (
                <div className="ek-rise phone-scroll mt-1.5 max-h-[230px] overflow-y-auto rounded-[18px] bg-surface-container-high py-1 shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
                    {results.length === 0 && <p className="px-4 py-3 text-[12.5px] text-on-surface-variant">{S.noResults}</p>}
                    {results.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => openPoi(p.id)}
                            className="relative flex w-full items-center gap-3 overflow-hidden px-4 py-1.5 text-left hover:bg-on-surface/5"
                        >
                            <MdDirections className="shrink-0 text-[20px] text-on-surface-variant" />
                            <span className="min-w-0">
                                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                                <span className="block text-[11.5px] text-on-surface-variant">{S.level(p.floor)}</span>
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** The route's top bar, as in the demo: back, the destination, + to plan the route */
export function RouteBar() {
    const { state, set, wide } = useMine();
    const ends = legEnds(state);
    return (
        <div className={`absolute left-3 top-3 z-30 ${wide ? "w-[290px]" : "right-3"}`} onClick={(e) => e.stopPropagation()}>
            <div className={BAR}>
                <IconBtn label={S.back} onClick={() => set({ view: "explore", sheet: ends && ends[1] !== "me" ? { kind: "poi", id: ends[1] } : null })} className="text-on-surface">
                    <MdArrowBack className="text-[20px]" />
                </IconBtn>
                <span className="min-w-0 flex-1 truncate px-1 text-[13.5px]">{ends ? placeName(ends[1]) : ""}</span>
                <IconBtn label={S.yourRoute} onClick={() => set({ view: "planner", picking: null })} className="text-on-surface">
                    <MdAdd className="text-[22px]" />
                </IconBtn>
            </div>
        </div>
    );
}

const SMALL = "relative flex size-[34px] items-center justify-center overflow-hidden rounded-full bg-surface-container-high/95 text-on-surface shadow-[0_2px_8px_rgba(0,0,0,0.28)] backdrop-blur";

const COMPASS_STEP = 45;

/**
 * View controls under the search bar, top right: compass and 3D/2D. The compass turns with the map; each tap turns
 * the map to the next 45° (north first when it's in between), always the same way round, and the map animates there.
 */
export function ViewControls({ top = "top-[64px]" }: { top?: string }) {
    const { state, set } = useMine();
    // Bearing keeps adding up (no jump back from 315° to 0°), so the map never spins the long way round
    const turn = () => set({ bearing: (Math.floor(state.bearing / COMPASS_STEP + 1e-6) + 1) * COMPASS_STEP });
    const facing = S.headings[(((Math.round(-state.bearing / COMPASS_STEP) % 8) + 8) % 8)];
    return (
        <div className={`absolute right-3 ${top} z-10 flex flex-col gap-2`} onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label={S.compass(facing)} title={S.compass(facing)} onClick={turn} className={SMALL}>
                <svg viewBox="0 0 24 24" className="size-[20px] transition-transform duration-300" style={{ transform: `rotate(${state.bearing}deg)` }} aria-hidden>
                    <path d="M12 3 L15.5 12 H8.5 Z" style={{ fill: "var(--mine-poi)" }} />
                    <path d="M12 21 L8.5 12 H15.5 Z" className="fill-on-surface-variant" />
                </svg>
            </button>
            <button type="button" onClick={() => set({ mode: state.mode === "3d" ? "2d" : "3d" })} className={`${SMALL} text-[11.5px] font-bold`}>
                <span key={state.mode} className="ek-pop">
                    {state.mode === "3d" ? S.mode3d : S.mode2d}
                </span>
            </button>
        </div>
    );
}

/** Zoom and locate, bottom right (zoom is left to pinch and scroll on the smallest screens) */
export function MapFabs({ onLocate }: { onLocate: () => void }) {
    const { state, set } = useMine();
    const zoom = (k: number) => set({ zoom: clampZoom(state.zoom * k) });
    return (
        <div className="absolute bottom-3 right-3 z-10 flex flex-col items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col overflow-hidden rounded-full bg-surface-container-high/95 text-on-surface shadow-[0_2px_8px_rgba(0,0,0,0.28)] compact:hidden">
                <button type="button" aria-label={S.zoomIn} title={S.zoomIn} disabled={state.zoom >= ZOOM_RANGE[1]} onClick={() => zoom(1.35)} className="relative flex size-[34px] items-center justify-center overflow-hidden disabled:opacity-35">
                    <MdAdd className="text-[18px]" />
                </button>
                <span className="mx-2 h-px bg-outline-variant" />
                <button type="button" aria-label={S.zoomOut} title={S.zoomOut} disabled={state.zoom <= ZOOM_RANGE[0]} onClick={() => zoom(1 / 1.35)} className="relative flex size-[34px] items-center justify-center overflow-hidden disabled:opacity-35">
                    <MdRemove className="text-[18px]" />
                </button>
            </div>
            <button
                type="button"
                aria-label={S.locate}
                title={S.locate}
                onClick={onLocate}
                className={`relative flex size-[44px] items-center justify-center overflow-hidden rounded-[16px] bg-primary-container text-on-primary-container shadow-[0_3px_10px_rgba(0,0,0,0.35)] compact:size-[38px] ${state.perm === "locating" ? "animate-pulse" : ""}`}
            >
                <MdMyLocation className="text-[20px]" />
            </button>
        </div>
    );
}

/**
 * The floor switcher: a chip with the current level that opens the building's levels, top floor first. A dot
 * marks the floors a route walks on, the person icon the floor you are on.
 */
export function FloorPicker({ marks = [], here, className = "absolute bottom-3 left-3", openDown = false }: { marks?: number[]; here?: number | null; className?: string; openDown?: boolean }) {
    const { state, set } = useMine();
    const [open, setOpen] = useState(false);
    const pick = (f: number) => {
        setOpen(false);
        if (f !== state.floor) set({ floor: f, toast: { text: S.floorToast(f), key: Date.now() } });
    };
    const other = marks.some((f) => f !== state.floor);
    const list = open && (
                <div className="ek-rise flex flex-col gap-0.5 rounded-[16px] bg-surface-container-high p-1 shadow-[0_4px_14px_rgba(0,0,0,0.35)]" role="listbox" aria-label={S.floorPicker}>
                    {[...FLOORS].reverse().map((f) => (
                        <button
                            key={f}
                            type="button"
                            role="option"
                            aria-selected={f === state.floor}
                            onClick={() => pick(f)}
                            className={`relative flex h-[30px] items-center gap-2 overflow-hidden rounded-[11px] pl-2.5 pr-3 text-left text-[12px] font-medium transition-colors ${f === state.floor ? "bg-primary text-on-primary" : "text-on-surface hover:bg-on-surface/10"}`}
                        >
                            <span className="w-[10px] text-center text-[13px] font-bold">{f}</span>
                            <span className="opacity-80">{S.levelNames[f]}</span>
                            {here === f && <MdPerson className="text-[13px]" />}
                            {marks.includes(f) && <span className="size-[6px] rounded-full" style={{ background: "var(--color-tertiary)" }} />}
                        </button>
                    ))}
                </div>
    );
    return (
        <div className={`${className} z-10 flex flex-col items-start gap-1.5`} onClick={(e) => e.stopPropagation()}>
            {!openDown && list}
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="relative flex h-[34px] items-center gap-1.5 overflow-hidden rounded-full bg-surface-container-high/95 pl-2.5 pr-3 text-[12px] font-semibold text-on-surface shadow-[0_2px_8px_rgba(0,0,0,0.28)] backdrop-blur"
            >
                <MdLayers className="text-[16px] text-primary" />
                <span key={state.floor} className="ek-pop">
                    {S.level(state.floor)}
                </span>
                {other && <span className="size-[6px] rounded-full" style={{ background: "var(--color-tertiary)" }} />}
                <MdExpandLess className={`text-[16px] text-on-surface-variant transition-transform ${open !== openDown ? "" : "rotate-180"}`} />
            </button>
            {openDown && list}
        </div>
    );
}

const NAV: { kind: NonNullable<Sheet>["kind"]; label: string; icon: typeof MdApartment }[] = [
    { kind: "building", label: S.navBuilding, icon: MdApartment },
    { kind: "venue", label: S.navMap, icon: MdOutlineLocationOn },
    { kind: "saved", label: S.navSaved, icon: MdBookmarkBorder },
];

/** The bottom bar (building, map scene, saved), labelled; a rail on foldables and tablets */
export function NavBar() {
    const { state, set, wide } = useMine();
    const active = state.view === "explore" ? state.sheet?.kind : undefined;
    return (
        <nav className={`relative z-30 flex shrink-0 bg-surface-container text-on-surface-variant ${wide ? "w-[72px] flex-col items-center gap-3 pt-[72px]" : "h-[58px] items-center justify-around px-2 compact:h-[52px]"}`}>
            {NAV.map(({ kind, label, icon: Icon }) => (
                <button
                    key={kind}
                    type="button"
                    onClick={() => set({ view: "explore", searching: false, sheet: active === kind ? null : ({ kind } as Sheet) })}
                    className={`relative flex flex-1 flex-col items-center gap-0.5 overflow-hidden py-1 transition-colors ${wide ? "w-full flex-none" : ""} ${active === kind ? "text-on-surface" : "hover:text-on-surface"}`}
                >
                    <span className={`flex h-[26px] w-[50px] items-center justify-center rounded-full transition-colors compact:w-[42px] ${active === kind ? "bg-primary/25" : ""}`}>
                        <Icon className="text-[19px]" />
                    </span>
                    <span className={`text-[10.5px] leading-[13px] ${active === kind ? "font-semibold" : "font-medium"}`}>{label}</span>
                </button>
            ))}
        </nav>
    );
}

/** "Your route": departure, destinations (+ adds a stop), recents and all places to pick from */
export function RoutePlanner() {
    const { state, set, update, toast } = useMine();
    const fields: ("from" | number)[] = ["from", ...state.stops.map((_, i) => i)];
    const picking = state.picking ?? (state.from ? (state.stops.length ? null : 0) : "from");
    const valueOf = (f: "from" | number) => (f === "from" ? state.from : state.stops[f]);
    const choose = (id: string) => {
        const target = picking ?? state.stops.length - 1;
        update((s) => {
            if (target === "from") return { ...s, from: id, picking: null };
            const stops = [...s.stops];
            stops[target] = id;
            return { ...s, stops, picking: null };
        });
    };
    const valid = state.from && state.stops.length > 0 && state.stops.every(Boolean);
    const show = () => {
        if (state.stops[0] === state.from) return toast(S.sameEnds);
        update((s) => ({ ...s, view: "preview", leg: 0, progress: 0, sheet: null, floor: s.from === "me" ? 0 : POI_BY_ID[s.from!].floor, recents: [...new Set([...s.stops, ...s.recents])].slice(0, 8) }));
    };
    const list = (ids: string[], icon: "history" | "place") =>
        ids.map((id) => (
            <button key={id} type="button" onClick={() => choose(id)} className="relative flex w-full items-center gap-3 overflow-hidden border-b border-outline-variant/60 px-1 py-2.5 text-left hover:bg-on-surface/5">
                {icon === "history" ? <MdHistory className="shrink-0 text-[21px] text-on-surface-variant" /> : <PoiBadge icon={poiIcon(POI_BY_ID[id])} color={poiColor(POI_BY_ID[id])} size={24} />}
                <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold">{POI_BY_ID[id].name}</span>
                    <span className="block text-[11.5px] text-on-surface-variant">
                        {POI_BY_ID[id].category} · {S.level(POI_BY_ID[id].floor)}
                    </span>
                </span>
            </button>
        ));
    return (
        <div className="m3-slide-in absolute inset-0 z-30 flex flex-col bg-surface text-on-surface" onClick={(e) => e.stopPropagation()}>
            <header className="flex items-center px-2 pt-2.5">
                <IconBtn label={S.close} onClick={() => set({ view: state.stops.length && state.from ? "preview" : "explore", picking: null })} className="text-on-surface">
                    <MdClose className="text-[21px]" />
                </IconBtn>
                <h2 className="flex-1 text-center text-[17px] font-semibold">{S.yourRoute}</h2>
                <IconBtn label={S.addStop} onClick={() => update((s) => ({ ...s, stops: [...s.stops, ""], picking: s.stops.length }))} className="text-on-surface">
                    <MdAdd className="text-[22px]" />
                </IconBtn>
            </header>
            <div className="mx-auto w-full max-w-[460px] px-3 pt-1.5">
                <div className="flex items-center gap-1">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        {fields.map((f) => {
                            const value = valueOf(f);
                            const active = picking === f;
                            return (
                                <div key={String(f)} className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => set({ picking: f })}
                                        className={`relative flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-[14px] px-3 py-1.5 text-left transition-colors ${active ? "bg-primary/15 ring-2 ring-primary" : "bg-surface-container-highest"}`}
                                    >
                                        <MdOutlineLocationOn className="shrink-0 text-[19px] text-on-surface-variant" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[10.5px] text-on-surface-variant">{f === "from" ? S.departure : S.destination}</span>
                                            <span className={`block truncate text-[13px] ${value ? "" : "text-on-surface-variant"}`}>{value ? placeName(value) : f === "from" ? S.chooseDeparture : S.chooseDestination}</span>
                                        </span>
                                        <MdDragIndicator className="shrink-0 text-[18px] text-on-surface-variant" aria-label={S.reorder} />
                                    </button>
                                    {typeof f === "number" && state.stops.length > 1 && (
                                        <IconBtn label={S.removeStop} onClick={() => update((s) => ({ ...s, stops: s.stops.filter((_, i) => i !== f), picking: null }))} className="size-[30px]">
                                            <MdClose className="text-[17px]" />
                                        </IconBtn>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    {state.stops.length === 1 && (
                        <IconBtn label={S.swap} onClick={() => state.from !== "me" && update((s) => ({ ...s, from: s.stops[0] || s.from, stops: [s.from ?? ""] }))}>
                            <MdSwapVert className="text-[21px]" />
                        </IconBtn>
                    )}
                </div>
            </div>
            <div className="phone-scroll mx-auto mt-2 min-h-0 w-full max-w-[460px] flex-1 overflow-y-auto px-4 pb-3">
                {picking === "from" && state.perm === "granted" && (
                    <button type="button" onClick={() => choose("me")} className="relative flex w-full items-center gap-3 overflow-hidden border-b border-outline-variant/60 px-1 py-2.5 text-left hover:bg-on-surface/5">
                        <MdMyLocation className="shrink-0 text-[21px] text-primary" />
                        <span className="text-[13.5px] font-semibold">{S.yourLocation}</span>
                    </button>
                )}
                <p className="mt-2 text-[11.5px] font-medium text-on-surface-variant">{S.recents}</p>
                {list(state.recents, "history")}
                <p className="mt-4 text-[11.5px] font-medium text-on-surface-variant">{S.allPlaces}</p>
                {list(
                    PLACES.map((p) => p.id).filter((id) => !state.recents.includes(id)),
                    "place",
                )}
            </div>
            <div className="mx-auto w-full max-w-[460px] px-4 pb-3 pt-2">
                <Btn onClick={show} disabled={!valid} className="h-[40px] w-full">
                    {S.showRoute}
                </Btn>
            </div>
        </div>
    );
}
