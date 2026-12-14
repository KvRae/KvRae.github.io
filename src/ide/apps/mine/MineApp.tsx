import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import { spawnRipple } from "../../../utils/ripple.ts";
import type { Device } from "../../devices.ts";
import { BluetoothDialog, LocationDialog, Onboarding, SplashScreen, Toast } from "./components.tsx";
import { center, ME, POI_BY_ID } from "./data.ts";
import MapView from "./MapView.tsx";
import { findPath, pathLength, positionAt } from "./route.ts";
import { FloorPicker, MapFabs, NavBar, RouteBar, RoutePlanner, SearchBar, ViewControls } from "./screens.tsx";
import { ArrivedSheet, BuildingSheet, DestinationsSheet, LiveGuidance, PoiSheet, SavedSheet, VenueSheet } from "./sheets.tsx";
import { INITIAL_STATE, legEnds, type Mine, MineContext, type MineState } from "./state.ts";
import { S } from "./strings.ts";

let lastLaunch = 0;

const THEME_KEY = "kvrae-mine-theme";
/** The app's own theme switch wins; until it is used, the app follows the emulator's theme (dark by default) */
const startTheme = (): MineState["theme"] => {
    const own = localStorage.getItem(THEME_KEY);
    if (own === "dark" || own === "light") return own;
    return localStorage.getItem("kvrae-phone-theme") === "light" ? "light" : "dark";
};
const fresh = (): MineState => ({ ...INITIAL_STATE, theme: startTheme() });
// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: MineState = fresh();

/** Walking speed of the simulated position during live navigation, in map units per second */
const WALK_SPEED = 34;

/**
 * The MINE demo app (com.machinestalk.indoornavigationenginedemo, "MachInNav Engine Demo") on the emulator: the
 * indoor map in 3D or 2D, search, the building/floor, place and saved sheets, the permission dialogs, the route
 * planner, the route with its Destinations sheet and live turn-by-turn navigation. The venue is a sample, routes
 * come from an A* search over its corridors, and the position is simulated.
 */
export default function MineApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<MineState>(saved);
    const dark = state.theme === "dark";

    useEffect(() => {
        saved = state;
    }, [state]);

    const themeTouched = useRef(false);
    useEffect(() => {
        if (themeTouched.current) localStorage.setItem(THEME_KEY, state.theme);
        themeTouched.current = true;
    }, [state.theme]);

    // Each Run cold-starts the app as a fresh install: splash, onboarding, then the permission dialogs again
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setState(fresh());
    }, [launchKey]);

    useEffect(() => {
        if (!state.splash) return;
        const timer = setTimeout(() => setState((s) => ({ ...s, splash: false })), 1700);
        return () => clearTimeout(timer);
    }, [state.splash]);

    useEffect(() => {
        if (!state.toast) return;
        const timer = setTimeout(() => setState((s) => ({ ...s, toast: null })), 2600);
        return () => clearTimeout(timer);
    }, [state.toast]);

    // Finding the position after Bluetooth is on
    useEffect(() => {
        if (state.perm !== "locating") return;
        const timer = setTimeout(() => setState((s) => ({ ...s, perm: "granted", floor: ME.floor, recenter: s.recenter + 1, toast: { text: S.located, key: Date.now() } })), 1300);
        return () => clearTimeout(timer);
    }, [state.perm]);

    const ends = legEnds(state);
    const path = useMemo(() => (ends ? findPath(ends[0], ends[1]) : null), [ends?.[0], ends?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

    // Live navigation: walk the route, following floors through the elevator
    useEffect(() => {
        if (state.view !== "live" || !path) return;
        const total = pathLength(path);
        let last = performance.now();
        const timer = setInterval(() => {
            const now = performance.now();
            const dt = (now - last) / 1000;
            last = now;
            setState((s) => {
                if (s.view !== "live") return s;
                const progress = Math.min(total, s.progress + WALK_SPEED * dt);
                const here = positionAt(path, progress);
                // In 3D the map turns so you always walk up the screen; the shortest way round
                const bearing = s.mode === "3d" ? s.bearing + ((((-here.heading - s.bearing) % 360) + 540) % 360) - 180 : s.bearing;
                                // No floor toast here: the turn-by-turn banner shows the level
                const next = { ...s, progress, floor: here.floor, bearing };
                return progress >= total ? { ...next, view: "arrived" } : next;
            });
        }, 60);
        return () => clearInterval(timer);
    }, [state.view, path]);

    const set = useCallback((patch: Partial<MineState>) => setState((s) => ({ ...s, ...patch })), []);
    const update = useCallback((fn: (s: MineState) => MineState) => setState(fn), []);
    const toast = useCallback((text: string) => setState((s) => ({ ...s, toast: { text, key: Date.now() } })), []);
    const openPoi = useCallback(
        (id: string) => setState((s) => ({ ...s, view: "explore", floor: POI_BY_ID[id].floor, sheet: { kind: "poi", id }, onMe: false, searching: false, query: POI_BY_ID[id].name })),
        [],
    );
    const directions = useCallback(
        (id: string) =>
            setState((s) =>
                s.perm === "granted"
                    ? { ...s, from: "me", stops: [id], leg: 0, progress: 0, view: "preview", floor: ME.floor, sheet: null, searching: false }
                    : { ...s, from: null, stops: [id], leg: 0, view: "planner", picking: "from", searching: false },
            ),
        [],
    );

    const onCamera = useCallback((patch: Partial<Pick<MineState, "zoom" | "bearing" | "tilt">>) => setState((s) => ({ ...s, ...patch })), []);

    const mine = useMemo<Mine>(() => ({ state, wide: device.rail, set, update, toast, openPoi, directions }), [state, device.rail, set, update, toast, openPoi, directions]);

    const onLocate = () => {
        // Bring you to the middle at the current zoom, turn and tilt (not just back to the plan's centre)
        if (state.perm === "granted") set({ floor: ME.floor, recenter: state.recenter + 1, onMe: true, sheet: null, view: state.view === "planner" ? "explore" : state.view });
        else if (state.perm === "denied") set({ perm: "location" });
    };

    const { view, sheet } = state;
    const routing = view === "preview" || view === "live" || view === "arrived";
    const live = view === "live" || view === "arrived";
    const here = live && path ? positionAt(path, state.progress) : null;
    const user = here ? (here.floor === state.floor ? here : null) : state.perm === "granted" && state.floor === ME.floor && (!routing || ends?.[0] === "me") ? { x: ME.at[0], y: ME.at[1] } : null;
    // Floors you walk on (the elevator passes the others)
    const pathFloors = path ? [...new Set(path.filter((p, i) => i > 0 && p.floor === path[i - 1].floor).map((p) => p.floor))] : [state.floor];
    const youFloor = here ? here.floor : state.perm === "granted" && (!routing || ends?.[0] === "me") ? ME.floor : null;
    const dialogs = (
        <>
            {!state.splash && state.onboarding === null && state.perm === "location" && <LocationDialog onAllow={() => set({ perm: "bluetooth" })} onDeny={() => set({ perm: "denied", toast: { text: S.noLocation, key: Date.now() } })} />}
            {state.perm === "bluetooth" && <BluetoothDialog onEnable={() => set({ perm: "locating", toast: { text: S.locating, key: Date.now() } })} onCancel={() => set({ perm: "denied", toast: { text: S.noLocation, key: Date.now() } })} />}
        </>
    );
    const sidePanel = device.rail && ((view === "explore" && sheet) || view === "preview" || view === "arrived");

    return (
        <MineContext.Provider value={mine}>
            <PhoneMockup
                device={device}
                themeClass={dark ? "mine-dark" : "mine-light"}
                fontClass="font-phone"
                onPointerDown={(e) => {
                    spawnRipple(e);
                    startDragScroll(e);
                }}
                overlay={
                    state.splash && (
                        <div className="absolute inset-0 z-50">
                            <SplashScreen />
                        </div>
                    )
                }
            >
                <div className={`relative flex h-full bg-surface text-on-surface ${device.rail ? "flex-row" : "flex-col"}`}>
                    {device.rail && view !== "planner" && <NavBar />}
                    <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
                        <MapView
                            floor={state.floor}
                            mode={state.mode}
                            camera={{ zoom: state.zoom, bearing: state.bearing, tilt: state.tilt }}
                            onCamera={onCamera}
                            selected={view === "explore" && sheet?.kind === "poi" ? sheet.id : null}
                            destination={routing && ends ? (ends[1] === "me" ? null : ends[1]) : null}
                            path={routing ? path : null}
                            progress={live ? state.progress : 0}
                            user={user}
                            navigating={live}
                            recenter={state.recenter}
                            offsetLeft={sidePanel ? 300 : 0}
                            focus={
                                here
                                    ? here.floor === state.floor
                                        ? [here.x, here.y]
                                        : null
                                    : view === "explore" && sheet?.kind === "poi"
                                      ? center(POI_BY_ID[sheet.id])
                                      : state.onMe && user
                                        ? [user.x, user.y]
                                        : null
                            }
                            follow={view === "live"}
                            offsetTop={!device.rail && ((view === "explore" && sheet) || view === "preview" || view === "arrived") ? -120 : 0}
                            onPoi={(id) => view === "explore" && openPoi(id)}
                            onBackground={() => view === "explore" && set({ sheet: null, searching: false })}
                            onUser={onLocate}
                            onPan={() => state.onMe && set({ onMe: false })}
                        />
                        {view === "explore" && <SearchBar />}
                        {view === "preview" && <RouteBar />}
                        {view !== "planner" && view !== "arrived" && <ViewControls top={view === "live" ? "top-[92px]" : "top-[66px]"} />}
                        {((view === "explore" && !(sheet && !device.rail)) || (view === "preview" && device.rail)) && <MapFabs onLocate={onLocate} />}
                        {(view === "explore" || view === "preview") && !(view === "explore" && sheet && !device.rail) && (
                            <FloorPicker
                                marks={routing ? pathFloors : []}
                                here={youFloor}
                                className={device.rail ? "absolute bottom-3 right-[62px]" : view === "preview" ? "absolute left-3 top-[66px]" : undefined}
                                openDown={view === "preview" && !device.rail}
                            />
                        )}
                        {view === "explore" && sheet?.kind === "poi" && <PoiSheet key={sheet.id} id={sheet.id} />}
                        {view === "explore" && sheet?.kind === "building" && <BuildingSheet />}
                        {view === "explore" && sheet?.kind === "venue" && <VenueSheet />}
                        {view === "explore" && sheet?.kind === "saved" && <SavedSheet />}
                        {view === "preview" && path && <DestinationsSheet path={path} />}
                        {view === "live" && path && <LiveGuidance path={path} />}
                        {view === "arrived" && <ArrivedSheet />}
                        {view === "planner" && <RoutePlanner />}
                        {!device.rail && dialogs}
                        <Toast />
                    </div>
                    {/* On foldables and tablets the system dialogs dim the whole screen, the rail included */}
                    {device.rail && dialogs}
                    {!state.splash && state.onboarding !== null && <Onboarding page={state.onboarding} onPage={(p) => set({ onboarding: p })} onDone={() => set({ onboarding: null })} />}
                    {!device.rail && view !== "planner" && view !== "live" && <NavBar />}
                </div>
            </PhoneMockup>
        </MineContext.Provider>
    );
}
