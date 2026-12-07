import { createContext, useContext } from "react";

/** Bottom sheets of the map screen: a place, the building (floor selector), the map scene, saved locations */
export type Sheet = null | { kind: "poi"; id: string } | { kind: "building" } | { kind: "venue" } | { kind: "saved" };

/**
 * explore: the map with search and sheets · planner: "Your route" · preview: the route on the map with the
 * Destinations sheet · live: turn-by-turn navigation · arrived: the end of the route
 */
export type View = "explore" | "planner" | "preview" | "live" | "arrived";

export type Permission = "location" | "bluetooth" | "locating" | "granted" | "denied";

export interface MineState {
    splash: boolean;
    /** Onboarding page, or null once it is done */
    onboarding: number | null;
    theme: "dark" | "light";
    /** Camera: zoom factor, rotation (degrees, 0 = north up) and tilt of the 3D view (degrees) */
    zoom: number;
    bearing: number;
    tilt: number;
    /** Which system dialog is up, or what came of them */
    perm: Permission;
    floor: number;
    mode: "3d" | "2d";
    view: View;
    sheet: Sheet;
    /** Search bar focused, and its text */
    searching: boolean;
    query: string;
    saved: string[];
    recents: string[];
    /** Route: departure ("me" or a place) and one or more destinations; `leg` is the one shown */
    from: string | null;
    stops: string[];
    leg: number;
    /** Planner field being chosen: the departure, or a destination's index */
    picking: "from" | number | null;
    /** Live navigation: distance walked along the leg, in map units */
    progress: number;
    /** Bumped to re-centre the map */
    recenter: number;
    /** The locate button (or a tap on you) brings you to the middle; dragging the map lets go */
    onMe: boolean;
    toast: { text: string; key: number } | null;
}

export const DEFAULT_TILT = 50;
export const ZOOM_RANGE: [number, number] = [0.6, 3.2];
export const clampZoom = (z: number) => Math.min(ZOOM_RANGE[1], Math.max(ZOOM_RANGE[0], z));

export const INITIAL_STATE: MineState = {
    splash: true,
    onboarding: 0,
    theme: "dark",
    zoom: 1,
    bearing: -30,
    tilt: DEFAULT_TILT,
    perm: "location",
    floor: 0,
    mode: "3d",
    view: "explore",
    sheet: null,
    searching: false,
    query: "",
    saved: ["cafe"],
    recents: ["food-court", "cinema", "pharmacy", "coworking", "gym", "info-desk"],
    from: null,
    stops: [],
    leg: 0,
    picking: null,
    progress: 0,
    recenter: 0,
    onMe: false,
    toast: null,
};

export interface Mine {
    state: MineState;
    /** Foldable and tablet: sheets become a side panel and the bar a rail */
    wide: boolean;
    set: (patch: Partial<MineState>) => void;
    update: (fn: (s: MineState) => MineState) => void;
    toast: (text: string) => void;
    /** Focus a place: its floor, highlighted, with its sheet open */
    openPoi: (id: string) => void;
    /** Start a route to a place, from your position when it is known */
    directions: (id: string) => void;
}

export const MineContext = createContext<Mine | null>(null);

export function useMine() {
    const ctx = useContext(MineContext);
    if (!ctx) throw new Error("useMine outside MineApp");
    return ctx;
}

/** Departure and destination of the leg shown */
export const legEnds = (s: MineState): [string, string] | null => {
    const to = s.stops[s.leg];
    const from = s.leg === 0 ? s.from : s.stops[s.leg - 1];
    return from && to ? [from, to] : null;
};
