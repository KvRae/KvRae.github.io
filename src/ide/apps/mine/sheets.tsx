import type { ReactNode } from "react";
import {
    MdAccessTime,
    MdArrowBack,
    MdArrowForward,
    MdBookmark,
    MdBookmarkBorder,
    MdCall,
    MdCheckCircle,
    MdDirections,
    MdDarkMode,
    MdDirectionsWalk,
    MdLightMode,
    MdElevator,
    MdLanguage,
    MdNavigation,
    MdOutlineLocationOn,
    MdRadioButtonChecked,
    MdShare,
    MdStraight,
    MdTurnLeft,
    MdTurnRight,
} from "react-icons/md";
import { Btn, IconBtn, PoiBadge, Sheet } from "./components.tsx";
import { BUILDING, FLOORS, hoursText, openNow, PLACES, POI_BY_ID, poiColor, poiIcon, totalArea } from "./data.ts";
import { instructions, metrics, placeName, positionAt, type Pt } from "./route.ts";
import { DEFAULT_TILT, legEnds, useMine } from "./state.ts";
import { S } from "./strings.ts";

function Status({ id }: { id: string }) {
    if (id === "me") return null;
    const open = openNow(POI_BY_ID[id]);
    if (open === null) return null;
    return <span className={`text-[11.5px] ${open ? "text-secondary" : "text-error"}`}>{open ? S.open : S.closed}</span>;
}

export function PoiSheet({ id }: { id: string }) {
    const { state, set, update, toast, directions } = useMine();
    const p = POI_BY_ID[id];
    const isSaved = state.saved.includes(id);
    const hours = hoursText(p);
    const close = () => set({ sheet: null });
    const toggleSave = () => {
        update((s) => ({ ...s, saved: isSaved ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));
        toast(isSaved ? S.removedToast(p.name) : S.savedToast(p.name));
    };
    return (
        <Sheet onClose={close}>
            <div className="flex items-center gap-3 pt-1">
                <PoiBadge icon={poiIcon(p)} color={poiColor(p)} />
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[15px] font-semibold leading-[20px]">{p.name}</h3>
                    <p className="truncate text-[12px] text-on-surface-variant">
                        {p.category} · {S.level(p.floor)}
                    </p>
                </div>
            </div>
            <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                <MdAccessTime className="text-[15px]" />
                {hours ?? S.noTime}
                {hours && <span className="text-outline">·</span>}
                <Status id={id} />
            </p>
            <h4 className="mt-3 text-[13px] font-semibold">{S.description}</h4>
            <p className="mt-1.5 text-[12.5px] leading-[19px] text-on-surface-variant">{p.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
                <Btn icon={<MdDirections className="text-[17px]" />} onClick={() => directions(id)}>
                    {S.directions}
                </Btn>
                {p.phone && (
                    <Btn kind="outline" icon={<MdCall className="text-[16px]" />} onClick={() => toast(S.callToast(p.name))}>
                        {S.call}
                    </Btn>
                )}
                <div className="ml-auto flex">
                    <IconBtn label={isSaved ? S.saved : S.save} onClick={toggleSave} className={isSaved ? "text-primary" : ""}>
                        {isSaved ? <MdBookmark className="ek-pop text-[20px]" /> : <MdBookmarkBorder className="text-[20px]" />}
                    </IconBtn>
                    <IconBtn label={S.website} onClick={() => toast(S.websiteToast)}>
                        <MdLanguage className="text-[19px]" />
                    </IconBtn>
                    <IconBtn label={S.share} onClick={() => toast(S.shareToast)}>
                        <MdShare className="text-[18px]" />
                    </IconBtn>
                </div>
            </div>
        </Sheet>
    );
}

function PlaceRow({ id, onClick, sub }: { id: string; onClick: () => void; sub?: string }) {
    const p = POI_BY_ID[id];
    return (
        <button type="button" onClick={onClick} className="relative flex w-full items-center gap-3 overflow-hidden rounded-[14px] px-1.5 py-2 text-left hover:bg-on-surface/5">
            <PoiBadge icon={poiIcon(p)} color={poiColor(p)} size={28} />
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{p.name}</span>
                <span className="block text-[11.5px] text-on-surface-variant">{sub ?? `${p.category} · ${S.level(p.floor)}`}</span>
            </span>
            <Status id={id} />
        </button>
    );
}

/** The building sheet: its floors as level cards; picking one shows that floor and its places */
export function BuildingSheet() {
    const { state, set, openPoi } = useMine();
    const places = PLACES.filter((p) => p.floor === state.floor);
    return (
        <Sheet onClose={() => set({ sheet: null })}>
            <h3 className="pt-1 text-center text-[18px] font-semibold">{BUILDING}</h3>
            <div className="mt-3 flex justify-center gap-2">
                {[...FLOORS].reverse().map((f) => (
                    <button
                        key={f}
                        type="button"
                        onClick={() => set({ floor: f, recenter: state.recenter + 1 })}
                        className={`relative flex w-[58px] flex-col items-center overflow-hidden rounded-[14px] py-2 transition-colors ${
                            f === state.floor ? "bg-primary text-on-primary" : "bg-surface-container-highest text-on-surface"
                        }`}
                    >
                        <span className="text-[19px] font-semibold leading-[24px]">{f}</span>
                        <span className="text-[9.5px] tracking-wider opacity-75">{S.levelShort}</span>
                    </button>
                ))}
            </div>
            <p className="mt-3 border-t border-outline-variant pt-3 text-center text-[12px] text-on-surface-variant">{S.selectFloor}</p>
            <p className="mt-3 text-[11.5px] font-medium text-on-surface-variant">{S.poisOn(places.length)}</p>
            <div key={state.floor} className="ek-fade-in mt-1">
                {places.map((p) => (
                    <PlaceRow key={p.id} id={p.id} onClick={() => openPoi(p.id)} sub={p.category} />
                ))}
            </div>
        </Sheet>
    );
}

/** The map scene sheet: the venue and what the engine does in it */
export function VenueSheet() {
    const { state, set } = useMine();
    const stats: [string, string][] = [
        [S.statFloors, String(FLOORS.length)],
        [S.statPois, String(PLACES.length)],
        [S.statArea, S.area(totalArea())],
    ];
    return (
        <Sheet onClose={() => set({ sheet: null })}>
            <h3 className="pt-1 text-[17px] font-semibold">{BUILDING}</h3>
            <p className="mt-0.5 text-[12px] text-on-surface-variant">{S.venueAddress}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
                {stats.map(([label, value]) => (
                    <div key={label} className="rounded-[14px] bg-surface-container-highest px-2 py-2.5 text-center">
                        <p className="text-[14px] font-semibold">{value}</p>
                        <p className="text-[10.5px] text-on-surface-variant">{label}</p>
                    </div>
                ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
                <h4 className="text-[13px] font-semibold">{S.appearance}</h4>
                <div className="flex rounded-full bg-surface-container-highest p-0.5">
                    {(["light", "dark"] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => set({ theme: t })}
                            className={`relative flex h-[28px] items-center gap-1 overflow-hidden rounded-full px-3 text-[11.5px] font-medium transition-colors ${state.theme === t ? "bg-primary text-on-primary" : "text-on-surface-variant"}`}
                        >
                            {t === "light" ? <MdLightMode className="text-[14px]" /> : <MdDarkMode className="text-[14px]" />}
                            {t === "light" ? S.light : S.dark}
                        </button>
                    ))}
                </div>
            </div>
            <h4 className="mt-4 text-[13px] font-semibold">{S.engineTitle}</h4>
            <ul className="mt-1.5 flex flex-col gap-1.5">
                {S.engineLines.map((line) => (
                    <li key={line} className="flex gap-2 text-[12px] leading-[17px] text-on-surface-variant">
                        <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-primary" />
                        {line}
                    </li>
                ))}
            </ul>
            <p className="mt-4 rounded-[12px] bg-primary/10 px-3 py-2 text-[11.5px] leading-[16px] text-on-surface">{S.previewNote}</p>
        </Sheet>
    );
}

export function SavedSheet() {
    const { state, set, openPoi } = useMine();
    return (
        <Sheet onClose={() => set({ sheet: null })}>
            <h3 className="pt-1 text-[17px] font-semibold">{S.savedTitle}</h3>
            {state.saved.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                    <MdBookmarkBorder className="text-[34px] text-on-surface-variant" />
                    <p className="mt-2 text-[13px] font-medium">{S.savedEmpty}</p>
                    <p className="text-[11.5px] text-on-surface-variant">{S.savedHint}</p>
                </div>
            ) : (
                <div className="mt-2">
                    {state.saved.map((id) => (
                        <PlaceRow key={id} id={id} onClick={() => openPoi(id)} />
                    ))}
                </div>
            )}
        </Sheet>
    );
}

/** The demo's Destinations sheet: both ends with their status, time and steps, Start and Next Location */
export function DestinationsSheet({ path }: { path: Pt[] }) {
    const { state, set, update } = useMine();
    const ends = legEnds(state);
    if (!ends) return null;
    const [from, to] = ends;
    const { minutes, steps } = metrics(path);
    const [first, last] = [path[0].floor, path[path.length - 1].floor];
    const end = (id: string, icon: ReactNode) => (
        <div className="flex items-center gap-2.5">
            <span className="text-[19px] text-on-surface-variant">{icon}</span>
            <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-[13.5px] font-semibold">{placeName(id)}</span>
                <Status id={id} />
            </span>
        </div>
    );
    // Time and steps as two tiles side by side, so the figures never wrap into the route's ends
    const figure = (icon: ReactNode, label: string, value: string) => (
        <div className="min-w-0 rounded-[14px] bg-surface-container-highest px-2.5 py-2">
            <span className="block text-[10.5px] leading-[13px] text-on-surface-variant">{label}</span>
            <span className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-[13.5px] font-semibold leading-[18px] compact:text-[12.5px]">
                <span className="shrink-0 text-[15px] text-on-surface-variant compact:hidden">{icon}</span>
                {value}
            </span>
        </div>
    );
    return (
        <Sheet onClose={() => set({ view: "explore", sheet: { kind: "poi", id: to } })}>
            <div key={state.leg} className="ek-fade-in">
                <div className="flex items-center gap-1">
                    <IconBtn label={S.back} onClick={() => set({ view: "explore", sheet: to === "me" ? null : { kind: "poi", id: to } })} className="-ml-2 text-on-surface">
                        <MdArrowBack className="text-[20px]" />
                    </IconBtn>
                    <h3 className="text-[18px] font-semibold">{S.destinationsTitle}</h3>
                </div>
                <div className="relative mt-1.5 flex flex-col gap-3">
                    <span className="absolute left-[9px] top-[22px] h-[calc(100%-40px)] w-px bg-outline" />
                    {end(from, <MdRadioButtonChecked />)}
                    {end(to, <MdOutlineLocationOn />)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                    {figure(<MdAccessTime />, S.estimatedTime, S.minutes(minutes))}
                    {figure(<MdDirectionsWalk />, S.stepsCount, S.steps(steps))}
                </div>
                {first !== last && (
                    <p className="mt-2 flex items-center gap-1.5 px-1 text-[11.5px] text-on-surface-variant">
                        <MdElevator className="text-[16px]" />
                        {S.viaElevator(first, last)}
                    </p>
                )}
                <div className="mt-3 flex justify-end gap-2">
                    <Btn kind="dark" icon={<MdNavigation className="rotate-45 text-[15px]" />} onClick={() => set({ view: "live", progress: 0, floor: path[0].floor, sheet: null, zoom: 1.8, tilt: 58 })}>
                        {S.start}
                    </Btn>
                    {state.leg < state.stops.length - 1 && (
                        <Btn onClick={() => update((s) => ({ ...s, leg: s.leg + 1, floor: POI_BY_ID[s.stops[s.leg]]?.floor ?? s.floor }))}>
                            {S.nextLocation} <MdArrowForward className="text-[16px]" />
                        </Btn>
                    )}
                </div>
            </div>
        </Sheet>
    );
}

const MANEUVER_ICON = { left: MdTurnLeft, right: MdTurnRight, elevator: MdElevator, arrive: MdOutlineLocationOn };

/** Live navigation: the next turn on top, what is left at the bottom */
export function LiveGuidance({ path }: { path: Pt[] }) {
    const { state, set, wide } = useMine();
    const ends = legEnds(state);
    if (!ends) return null;
    const steps = instructions(path, placeName(ends[1]));
    const next = steps.find((s) => s.at > state.progress + 0.5) ?? steps[steps.length - 1];
    const toNext = Math.max(0, Math.round((next.at - state.progress) * 0.25));
    const total = metrics(path);
    const left = Math.max(0, Math.round(total.meters * (1 - state.progress / Math.max(1, steps[steps.length - 1].at))));
    const Icon = toNext > 15 && next.kind !== "elevator" ? MdStraight : MANEUVER_ICON[next.kind];
    const here = positionAt(path, state.progress);
    return (
        <>
            {/* On foldables and tablets both cards keep the side panel's width, so the map stays in view */}
            <div className={`ek-rise absolute top-3 z-20 flex items-center gap-3 rounded-[20px] bg-primary-container px-3.5 py-3 text-on-primary-container shadow-lg ${wide ? "left-3 w-[290px]" : "inset-x-3"}`}>
                <Icon className="shrink-0 text-[34px]" />
                <div className="min-w-0">
                    <p className="text-[18px] font-semibold leading-[22px]">{S.inMeters(toNext)}</p>
                    <p className="truncate text-[12.5px] opacity-85">{toNext > 15 && next.kind !== "elevator" ? S.goStraight : next.text}</p>
                </div>
                <span className="ml-auto shrink-0 rounded-full bg-on-primary-container/15 px-2 py-0.5 text-[10.5px] font-medium">{S.level(here.floor)}</span>
            </div>
            <div
                className={`absolute z-20 flex items-center gap-3 bg-surface-container-low px-4 pb-4 pt-3.5 shadow-[0_-6px_24px_rgba(0,0,0,0.35)] ${
                    wide ? "ek-dialog bottom-3 left-3 w-[290px] rounded-[24px]" : "ek-sheet inset-x-0 bottom-0 rounded-t-[24px]"
                }`}
            >
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{placeName(ends[1])}</p>
                    <p className="text-[12px] text-on-surface-variant">{S.remaining(left, Math.max(1, Math.round(left / 60)))}</p>
                </div>
                <Btn kind="danger" onClick={() => set({ view: "preview", progress: 0, zoom: 1, tilt: DEFAULT_TILT })}>
                    {S.end}
                </Btn>
            </div>
        </>
    );
}

export function ArrivedSheet() {
    const { state, set } = useMine();
    const ends = legEnds(state);
    const name = ends ? placeName(ends[1]) : "";
    const more = state.leg < state.stops.length - 1;
    return (
        <Sheet onClose={() => set({ view: "explore", stops: [], leg: 0 })}>
            <div className="flex flex-col items-center py-2 text-center">
                <MdCheckCircle className="ek-pop text-[44px] text-secondary" />
                <h3 className="mt-2 text-[18px] font-semibold">{S.arrived}</h3>
                <p className="mt-1 text-[12.5px] text-on-surface-variant">{S.arrivedAt(name)}</p>
                <div className="mt-4 flex gap-2">
                    {more && (
                        <Btn onClick={() => set({ view: "preview", leg: state.leg + 1, progress: 0, zoom: 1, tilt: DEFAULT_TILT })}>
                            {S.nextLocation} <MdArrowForward className="text-[16px]" />
                        </Btn>
                    )}
                    <Btn kind={more ? "tonal" : "filled"} onClick={() => set({ view: "explore", stops: [], leg: 0, progress: 0, sheet: null, zoom: 1, tilt: DEFAULT_TILT })}>
                        {S.done}
                    </Btn>
                </div>
            </div>
        </Sheet>
    );
}
