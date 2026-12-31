import { createContext, useContext } from "react";
import type { Lang, StringKey } from "./strings.ts";

export type HisnScreen =
    | "splash"
    | "welcome"
    | "explain"
    | "setup"
    /** Android's own switch, simulated */
    | "system"
    | "main"
    | "layer"
    | "strict"
    | "sites"
    | "wait"
    /** The demo's own page: a harmless picture app in which a detection can be simulated */
    | "sample"
    | "cover"
    /** Turning off: a breath, five prayers, then the choice */
    | "stop"
    | "prayers"
    | "choice";

export type Tab = "home" | "activity" | "permissions";

/** What the store version can add, in the app's order. The first one is the switch that everything needs. */
export type Layer = "screen" | "warning" | "battery" | "people" | "wait";
export const LAYERS: Layer[] = ["screen", "warning", "battery", "people", "wait"];

export const LAYER_TITLE: Record<Layer, StringKey> = {
    screen: "permission_screen",
    warning: "setup_notifications_title",
    battery: "setup_battery_title",
    people: "blur_people",
    wait: "wait",
};
export const LAYER_WHY: Record<Layer, StringKey> = {
    screen: "permission_screen_text",
    warning: "layer_warning",
    battery: "layer_battery",
    people: "layer_people",
    wait: "layer_wait",
};

export type Strictness = "strict" | "balanced" | "relaxed";
export const WAITS = ["hour_1", "hours_12", "day_1", "days_3"] as const satisfies StringKey[];
export type Wait = (typeof WAITS)[number];

export interface HisnState {
    screen: HisnScreen;
    tab: Tab;
    lang: Lang;
    /** Protection is on. Only then does "screen" count as a layer. */
    on: boolean;
    layers: Layer[];
    strictness: Strictness;
    sites: string[];
    wait: Wait | null;
    log: { app: StringKey; result: StringKey; covered: boolean }[];
}

export const INITIAL_STATE: HisnState = {
    screen: "splash",
    tab: "home",
    lang: "ar",
    on: false,
    layers: [],
    strictness: "strict",
    sites: [],
    wait: null,
    log: [],
};

export interface Hisn {
    state: HisnState;
    t: (key: StringKey, ...values: (string | number)[]) => string;
    set: (patch: Partial<HisnState>) => void;
    go: (screen: HisnScreen) => void;
    addLayer: (layer: Layer) => void;
    toggleLang: () => void;
}

export const HisnContext = createContext<Hisn | null>(null);

export function useHisn() {
    const hisn = useContext(HisnContext);
    if (!hisn) throw new Error("useHisn must be used inside HisnApp");
    return hisn;
}

/** The first layer that is still missing */
export const nextLayer = (state: HisnState) => LAYERS.find((l) => l !== "screen" && !state.layers.includes(l));

/** Layers that count now: the switch itself, and what was added */
export const levelOf = (state: HisnState) => (state.on ? 1 + state.layers.length : 0);

export const stageOf = (level: number): StringKey =>
    level === 0 ? "status_not_protected" : level === 1 ? "stage_beginning" : level < 4 ? "stage_growing" : level < LAYERS.length ? "stage_strong" : "stage_full";
