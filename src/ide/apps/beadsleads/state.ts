import { createContext, useContext } from "react";
import { type Beads, EMPTY, type Level, positionKey } from "./game.ts";

export type Scene = "splash" | "menu" | "game";
/** howto is a page of rules; the app has a playable tutorial */
export type MenuPanel = "main" | "modes" | "level" | "settings" | "stats" | "howto";

/** A moment of the game, to go back to */
type Position = Pick<Match, "beads" | "turn" | "moves" | "seen" | "last">;

export interface Match {
    /** A new number for every game, so the timer starts again */
    id: number;
    mode: "cpu" | "pvp";
    /** CPU level (vs. CPU only) */
    level: Level;
    /** Fair start, as set when the game began */
    fair: boolean;
    /** Who made the first move; null with two players, when either may */
    first: 1 | 2 | null;
    beads: Beads;
    /** Whose move it is; null before the first move of a two-player game */
    turn: 1 | 2 | null;
    winner: 0 | 1 | 2;
    /** The same position came back a third time */
    draw: boolean;
    line: number[] | null;
    /** The loser had no legal move left */
    blocked: boolean;
    paused: boolean;
    /** Result card, shown a moment after the winning move */
    over: boolean;
    moves: number;
    /** How often each position (positionKey) has been seen, for the draw */
    seen: Record<number, number>;
    /** Last move, for the landing animation */
    last: { bead: number; to: number } | null;
    /** Every position before this one, for undo */
    past: Position[];
    /** The best move, while it is shown */
    hint: [number, number] | null;
    /** The move count from which a hint, or an undo, is allowed again */
    hintReadyAt: number;
    undoReadyAt: number;
}

/** Score of the games played in a row in one mode */
export interface Series {
    p1: number;
    p2: number;
}

/** Every choice is the index of its option in the lists below */
export interface Settings {
    sound: boolean;
    beads: number;
    board: number;
    background: number;
    timer: number;
    starter: number;
    hints: number;
    undo: boolean;
    /** Neither player's first bead may go in the center */
    fairStart: boolean;
    /** Suggest how to play on PLAY, until it's taken or skipped */
    tutorialOffer: boolean;
}

export const BEADS = ["classic", "lemon", "berry", "royal"] as const;
export const BOARDS = ["honey", "wood", "ice"] as const;
export const BACKGROUNDS = ["sand", "garden", "ocean", "night"] as const;
/** Seconds per move; 0 is off */
export const TIMERS = [0, 10, 20, 30] as const;
/** Who makes the first move against the CPU */
export const STARTERS = ["you", "cpu", "turns"] as const;
/** One hint in this many turns; 0 is none */
export const HINTS = [0, 3, 5] as const;
/** The turns from one undo to the next */
export const UNDO_EVERY = 3;

export const DEFAULTS: Settings = { sound: true, beads: 0, board: 0, background: 0, timer: 2, starter: 0, hints: 1, undo: true, fairStart: false, tutorialOffer: true };

/** Games against the CPU */
export interface Stats {
    played: number;
    /** By level: easy, normal, hard */
    wins: [number, number, number];
    streak: number;
    best: number;
}

export interface BlState {
    scene: Scene;
    menuPanel: MenuPanel;
    settings: Settings;
    stats: Stats;
    match: Match;
    series: Series;
    /** Last CPU level picked */
    level: Level;
    /** Bumped to play the circle wipe between scenes */
    wipe: number;
}

const STATS_KEY = "kvrae-beadsleads-stats";
const SETTINGS_KEY = "kvrae-beadsleads-settings";

let games = 0;
export const newMatch = (mode: Match["mode"], level: Level = "normal", first: Match["first"] = mode === "cpu" ? 1 : null, fair = false): Match => ({
    id: ++games,
    mode,
    level,
    fair,
    first,
    beads: EMPTY,
    turn: first,
    winner: 0,
    draw: false,
    blocked: false,
    line: null,
    paused: false,
    over: false,
    moves: 0,
    seen: { [positionKey(EMPTY, first ?? 1)]: 1 },
    last: null,
    past: [],
    hint: null,
    hintReadyAt: 0,
    undoReadyAt: 0,
});

/** As set in Settings. Taking turns, you start the first game, then whoever didn't start the last one. */
export const firstPlayer = (mode: Match["mode"], settings: Settings, last: Match["first"] = null): Match["first"] => {
    if (mode === "pvp") return null;
    const starter = STARTERS[settings.starter];
    return starter === "cpu" || (starter === "turns" && last === 1) ? 2 : 1;
};

/** Left before its end, so it can be continued */
export const unfinished = (m: Match) => m.moves > 0 && !m.winner && !m.draw;

export const NO_SERIES: Series = { p1: 0, p2: 0 };
export const NO_STATS: Stats = { played: 0, wins: [0, 0, 0], streak: 0, best: 0 };

function read(key: string): unknown {
    try {
        return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
        return null;
    }
}

/** Stats and settings stay in the browser, as the app keeps them on the phone */
function loadStats(): Stats {
    const s = read(STATS_KEY) as Partial<Stats> | null;
    const ok = s && Array.isArray(s.wins) && s.wins.length === 3 && [s.played, s.streak, s.best, ...s.wins].every((n) => typeof n === "number");
    return ok ? (s as Stats) : NO_STATS;
}

const OPTIONS = { beads: BEADS, board: BOARDS, background: BACKGROUNDS, timer: TIMERS, starter: STARTERS, hints: HINTS };

function loadSettings(): Settings {
    const s = read(SETTINGS_KEY) as Partial<Settings> | null;
    const settings = { ...DEFAULTS };
    if (typeof s?.sound === "boolean") settings.sound = s.sound;
    for (const key of ["undo", "fairStart", "tutorialOffer"] as const) if (typeof s?.[key] === "boolean") settings[key] = s[key];
    for (const key of Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]) {
        const v = s?.[key];
        if (typeof v === "number" && v in OPTIONS[key]) settings[key] = v;
    }
    return settings;
}

function write(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* private browsing: kept until the page closes */
    }
}
export const saveStats = (stats: Stats) => write(STATS_KEY, stats);
export const saveSettings = (settings: Settings) => write(SETTINGS_KEY, settings);

export const freshState = (): BlState => ({
    scene: "splash",
    menuPanel: "main",
    settings: loadSettings(),
    stats: loadStats(),
    match: newMatch("cpu"),
    series: NO_SERIES,
    level: "normal",
    wipe: 0,
});

export type Sound = "click" | "drop" | "fail" | "game-over" | "tick" | "tick-last" | "time-up";

export interface Bl {
    state: BlState;
    set: (patch: Partial<BlState>) => void;
    update: (fn: (s: BlState) => BlState) => void;
    /** Change scene behind the circle wipe */
    go: (scene: Scene, patch?: Partial<BlState>) => void;
    click: () => void;
    play: (sound: Sound) => void;
}

export const BlContext = createContext<Bl | null>(null);

export function useBl() {
    const ctx = useContext(BlContext);
    if (!ctx) throw new Error("useBl outside BeadsLeadsApp");
    return ctx;
}
