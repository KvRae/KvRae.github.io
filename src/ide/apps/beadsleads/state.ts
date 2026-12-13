import { createContext, useContext } from "react";
import { type Beads, EMPTY, type Level, positionKey } from "./game.ts";

/** Unity scenes (Login → Menu → Game1/Game2), plus the splash and the app closed by QUIT GAME */
export type Scene = "splash" | "login" | "menu" | "game" | "closed";
/** Panels of the Login scene, switched with SetActive in the app */
export type LoginPanel = "welcome" | "signin" | "verify";
/** Panels of the Menu scene; howto replaces the video link */
export type MenuPanel = "main" | "modes" | "level" | "settings" | "account" | "feedback" | "feedbackSent" | "howto";

export interface Match {
    /** Game1 plays against the CPU, Game2 is two players on one phone */
    mode: "cpu" | "pvp";
    /** CPU level (vs. CPU only) */
    level: Level;
    beads: Beads;
    /** Whose move it is; null before the first move of a two-player game (either may start, as in the app) */
    turn: 1 | 2 | null;
    winner: 0 | 1 | 2;
    /** The same position came back a third time (mock addition: the app never ended a game without a winner) */
    draw: boolean;
    line: number[] | null;
    /** The loser had no legal move left */
    blocked: boolean;
    paused: boolean;
    /** Game-over panel, shown a moment after the winning move */
    over: boolean;
    moves: number;
    /** How often each position (positionKey) has been seen, for the draw */
    seen: Record<number, number>;
    /** Last move, for the landing animation */
    last: { bead: number; to: number } | null;
}

/** Score of the games played in a row in one mode, shown in the game's top bar */
export interface Series {
    p1: number;
    p2: number;
    draws: number;
}

export interface BlState {
    scene: Scene;
    loginPanel: LoginPanel;
    menuPanel: MenuPanel;
    /** Output of the verify screens */
    message: string;
    /** AccountManager.userName: "N/A" for guests */
    user: string;
    /** Settings: sound, bead colours (DEFAULT / LEMON), game background (Default / Classic) */
    sound: boolean;
    beadColor: 0 | 1;
    bg: 0 | 1;
    /** Move timer (mock addition): index into TIMER_SECONDS */
    timer: number;
    stats: { played: number; won: number };
    match: Match;
    series: Series;
    /** Last CPU level picked */
    level: Level;
    /** Bumped to play the circle wipe between scenes */
    wipe: number;
}

/** Seconds per move for each MOVE TIMER option; 0 is off */
export const TIMER_SECONDS = [0, 10, 20] as const;

export const STATS_KEY = "kvrae-beadsleads-stats";

export const newMatch = (mode: Match["mode"], level: Level = "normal"): Match => ({
    mode,
    level,
    beads: EMPTY,
    turn: mode === "cpu" ? 1 : null,
    winner: 0,
    draw: false,
    blocked: false,
    line: null,
    paused: false,
    over: false,
    moves: 0,
    seen: { [positionKey(EMPTY, 1)]: 1 },
    last: null,
});

export const NO_SERIES: Series = { p1: 0, p2: 0, draws: 0 };

/** Games played and won are kept on the device (PlayerPrefs in the app) */
export function loadStats(): BlState["stats"] {
    try {
        const s = JSON.parse(localStorage.getItem(STATS_KEY) ?? "");
        if (typeof s?.played === "number" && typeof s?.won === "number") return s;
    } catch {
        /* first run */
    }
    return { played: 0, won: 0 };
}

export const freshState = (): BlState => ({
    scene: "splash",
    loginPanel: "welcome",
    menuPanel: "main",
    message: "",
    user: "N/A",
    sound: true,
    beadColor: 0,
    bg: 0,
    timer: 1,
    stats: loadStats(),
    match: newMatch("cpu"),
    series: NO_SERIES,
    level: "normal",
    wipe: 0,
});

export interface Bl {
    state: BlState;
    set: (patch: Partial<BlState>) => void;
    update: (fn: (s: BlState) => BlState) => void;
    /** Change scene behind the circle wipe */
    go: (scene: Scene, patch?: Partial<BlState>) => void;
    /** Button click sound, as every Unity button played ClickSound */
    click: () => void;
    play: (sound: "click" | "drag" | "fail" | "game-over") => void;
    /** Foldable and tablet */
    wide: boolean;
}

export const BlContext = createContext<Bl | null>(null);

export function useBl() {
    const ctx = useContext(BlContext);
    if (!ctx) throw new Error("useBl outside BeadsLeadsApp");
    return ctx;
}
