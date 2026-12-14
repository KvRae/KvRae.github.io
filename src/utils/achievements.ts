import { useSyncExternalStore } from "react";
import type { IconType } from "react-icons";
import {
    MdAirplanemodeActive,
    MdBedtime,
    MdBugReport,
    MdCake,
    MdCallMerge,
    MdCelebration,
    MdCode,
    MdContentCopy,
    MdCoffee,
    MdDeleteForever,
    MdDownload,
    MdEmojiEvents,
    MdExitToApp,
    MdHandshake,
    MdHistory,
    MdInventory2,
    MdKeyboardReturn,
    MdLinkOff,
    MdMenuBook,
    MdNotificationsActive,
    MdOutlineSwapHoriz,
    MdPalette,
    MdPause,
    MdPictureInPictureAlt,
    MdPlayArrow,
    MdPrint,
    MdRateReview,
    MdRocketLaunch,
    MdSearch,
    MdSnooze,
    MdTabUnselected,
    MdTimer,
    MdTouchApp,
    MdTrendingUp,
    MdWarningAmber,
    MdDeveloperMode,
    MdVideogameAsset,
    MdArrowBack,
} from "react-icons/md";
import { PiBird, PiDevicesBold } from "react-icons/pi";
import type { ShapeName } from "./shapes.ts";

/*
 * Achievements: every easter egg (and a few gentle things any visitor does) unlocks one. Stored in localStorage
 * (`kvrae-achievements`: id -> unlock time). unlock() is a no-op once an id is in; otherwise it saves and announces
 * (AchievementToast in components/, mounted by App). The trophy panel is ide/ui/AchievementsPanel.tsx.
 */

export type AchievementGroup = "Exploring" | "Phone" | "Terminal" | "Debugger" | "Editor" | "Around the site";

export interface Achievement {
    id: string;
    title: string;
    /** Shown once unlocked: how you got it */
    how: string;
    /** Shown while locked */
    hint: string;
    icon: IconType;
    shape: ShapeName;
    group: AchievementGroup;
}

const LIST = [
    // Gentle ones: anyone browsing finds these
    { id: "two-sides", group: "Exploring", title: "Two Sides", how: "Switched between the Profile and the IDE.", hint: "There's another way to see this site. Try the switch at the top.", icon: MdOutlineSwapHoriz, shape: "flower" },
    { id: "whole-story", group: "Exploring", title: "The Whole Story", how: "Read the profile all the way down to Contact.", hint: "Scroll the profile to the very end.", icon: MdMenuBook, shape: "cookie9" },
    { id: "it-runs", group: "Exploring", title: "It Runs!", how: "Launched an app on the virtual phone.", hint: "Press Run, or Try it live on an app.", icon: MdPlayArrow, shape: "sunny" },
    { id: "for-the-files", group: "Exploring", title: "For the Files", how: "Downloaded the résumé.", hint: "Grab a copy of the résumé.", icon: MdDownload, shape: "squircle" },
    { id: "two-cents", group: "Exploring", title: "Two Cents", how: "Sent feedback about the site.", hint: "Tell me what you think of the site.", icon: MdRateReview, shape: "cookie4" },
    { id: "origami", group: "Exploring", title: "Origami", how: "Folded the foldable phone.", hint: "Pick the foldable device, then fold it.", icon: PiDevicesBold, shape: "flower" },

    // The phone
    { id: "developer", group: "Phone", title: "Now You're a Developer", how: "Tapped the build number seven times.", hint: "Some build numbers like to be tapped. A lot.", icon: MdDeveloperMode, shape: "cookie9" },
    { id: "shade", group: "Phone", title: "Pull-Down Gossip", how: "Opened the phone's notification shade.", hint: "Phones keep secrets above the status bar.", icon: MdNotificationsActive, shape: "sunny" },
    { id: "airplane", group: "Phone", title: "Cabin Crew, Take Seats", how: "Turned on airplane mode.", hint: "Find the quick settings and go offline.", icon: MdAirplanemodeActive, shape: "cookie4" },
    { id: "anr", group: "Phone", title: "App Isn't Responding", how: "Tapped so fast the app gave up.", hint: "Patience is a virtue. Impatience is an easter egg.", icon: MdTouchApp, shape: "squircle" },
    { id: "long-press", group: "Phone", title: "Hold That Thought", how: "Long-pressed an app icon for its shortcuts.", hint: "Some icons do more if you hold them.", icon: MdTimer, shape: "flower" },
    { id: "material-you", group: "Phone", title: "Material You, Truly", how: "Changed the wallpaper and the colours followed.", hint: "Make the phone yours: a new look, new colours.", icon: MdPalette, shape: "cookie9" },
    { id: "peek-back", group: "Phone", title: "Peek Behind", how: "Swiped back with the predictive back gesture.", hint: "On an inner screen, swipe in from the edge.", icon: MdArrowBack, shape: "sunny" },

    // The terminal
    { id: "root-recruiter", group: "Terminal", title: "Root Recruiter", how: "Ran sudo hire karam.", hint: "In the terminal, try being root.", icon: MdHandshake, shape: "sunny" },
    { id: "kernel-panic", group: "Terminal", title: "Kernel Panic", how: "Ran rm -rf / (nothing was harmed).", hint: "Type the one command every sysadmin fears.", icon: MdDeleteForever, shape: "cookie4" },
    { id: "blame", group: "Terminal", title: "It Was the Intern", how: "Ran git blame.", hint: "Find out who wrote this. Git knows.", icon: MdSearch, shape: "squircle" },
    { id: "teapot", group: "Terminal", title: "418 I'm a Teapot", how: "Asked the terminal for coffee.", hint: "Developers run on one drink. Ask for it.", icon: MdCoffee, shape: "flower" },
    { id: "vim", group: "Terminal", title: "Vim Survivor", how: "Got out of vim.", hint: "Open the editor famous for not letting you leave. Then leave.", icon: MdKeyboardReturn, shape: "cookie9" },
    { id: "npm", group: "Terminal", title: "Heavier Than a Black Hole", how: "Sat through npm install.", hint: "Install some dependencies. Bring snacks.", icon: MdInventory2, shape: "sunny" },
    { id: "no-escape", group: "Terminal", title: "Hotel California", how: "Tried to exit the terminal.", hint: "Try to leave the terminal.", icon: MdExitToApp, shape: "cookie4" },
    { id: "merge", group: "Terminal", title: "Branches Collide", how: "Ran git merge and got a conflict.", hint: "Branches don't always get along.", icon: MdCallMerge, shape: "squircle" },
    { id: "resolved", group: "Terminal", title: "Conflict Resolver", how: "Resolved the README merge conflict.", hint: "Every conflict deserves a resolution.", icon: MdCelebration, shape: "flower" },

    // The debugger
    { id: "breakpoint", group: "Debugger", title: "Freeze!", how: "Paused an app on a breakpoint.", hint: "Don't just run it: debug it.", icon: MdPause, shape: "cookie9" },
    { id: "duck-talk", group: "Debugger", title: "Duck Whisperer", how: "Explained a bug to the rubber duck.", hint: "Some ducks are very good listeners.", icon: PiBird, shape: "sunny" },
    { id: "quack", group: "Debugger", title: "Quack", how: "Poked the duck during a debug session.", hint: "Debugging is less lonely with company. Say hi.", icon: MdBugReport, shape: "cookie4" },

    // The code editor
    { id: "copycat", group: "Editor", title: "Ctrl+C Engineer", how: "Copied code from the editor.", hint: "Borrow some code. Credit the source.", icon: MdContentCopy, shape: "squircle" },
    { id: "promoted", group: "Editor", title: "Promoted by Refactor", how: "Renamed Karam to Senior Karam.", hint: "Right-click the code and refactor something.", icon: MdTrendingUp, shape: "flower" },
    { id: "decaf", group: "Editor", title: "Decaffeinated", how: "Optimized imports: 3 coffees removed.", hint: "The right-click menu can tidy up imports.", icon: MdCode, shape: "cookie9" },
    { id: "warnings", group: "Editor", title: "Warnings Are Suggestions", how: "Clicked the warnings counter.", hint: "That yellow number in the editor's corner.", icon: MdWarningAmber, shape: "sunny" },

    // The rest of the site
    { id: "god-mode", group: "Around the site", title: "God Mode", how: "Typed the Konami code.", hint: "A classic cheat code still works here.", icon: MdVideogameAsset, shape: "cookie4" },
    { id: "friday", group: "Around the site", title: "Friday Deploy", how: "Shipped on a Friday anyway.", hint: "Run an app on a Friday. Be brave.", icon: MdRocketLaunch, shape: "squircle" },
    { id: "not-found", group: "Around the site", title: "Lost in the Manifest", how: "Followed a link to a page that doesn't exist.", hint: "Not every link leads somewhere. Make one up.", icon: MdLinkOff, shape: "flower" },
    { id: "birthday", group: "Around the site", title: "Make a Wish", how: "Blew out the birthday candles.", hint: "Come back on June 8.", icon: MdCake, shape: "cookie9" },
    { id: "screensaver", group: "Around the site", title: "Idle Hands", how: "Let the IDE nap until the screensaver came on.", hint: "Step away from the IDE for a while.", icon: MdSnooze, shape: "sunny" },
    { id: "corner", group: "Around the site", title: "Perfect Corner", how: "Saw the screensaver's logo land in a corner.", hint: "Wait for the bouncing logo to land just right.", icon: MdEmojiEvents, shape: "cookie4" },
    { id: "pip", group: "Around the site", title: "Picture in Picture", how: "Took a running app along to the Profile.", hint: "Run an app, then visit the Profile.", icon: MdPictureInPictureAlt, shape: "squircle" },
    { id: "came-back", group: "Around the site", title: "The Tab Missed You", how: "Came back to this tab after leaving it.", hint: "Visit another tab for a moment, then return.", icon: MdTabUnselected, shape: "flower" },
    { id: "night-owl", group: "Around the site", title: "Night Owl", how: "Opened the IDE after midnight.", hint: "Some things only happen between midnight and 5.", icon: MdBedtime, shape: "cookie9" },
    { id: "rewind", group: "Around the site", title: "Time Traveller", how: "Replayed the intro and rewound the clock.", hint: "There's a way to watch the loading screen again.", icon: MdHistory, shape: "sunny" },
    { id: "paper-trail", group: "Around the site", title: "Paper Trail", how: "Printed the résumé.", hint: "Old-school recruiters still print things.", icon: MdPrint, shape: "cookie4" },
] as const satisfies readonly Achievement[];

export type AchievementId = (typeof LIST)[number]["id"];
export const ACHIEVEMENTS: readonly Achievement[] = LIST;
export const ACHIEVEMENT_BY_ID = Object.fromEntries(LIST.map((a) => [a.id, a])) as Record<AchievementId, Achievement>;
export const ACHIEVEMENT_TOTAL = LIST.length;

/* ---------- Store ---------- */

const KEY = "kvrae-achievements";
const CELEBRATED_KEY = "kvrae-achievements-celebrated";
/** Window event announcing a fresh unlock (AchievementToast listens) */
export const ACHIEVEMENT_EVENT = "kvrae-achievement";
export interface AchievementUnlock {
    id: AchievementId;
    /** How many are unlocked now, this one included */
    count: number;
    /** All of them are in, and the celebration hasn't played yet */
    complete: boolean;
}

/** id -> unlock time (ms) */
export type Unlocked = Partial<Record<AchievementId, number>>;

function read(): Unlocked {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
        const out: Unlocked = {};
        for (const [id, at] of Object.entries(raw)) if (id in ACHIEVEMENT_BY_ID && typeof at === "number") out[id as AchievementId] = at;
        return out;
    } catch {
        return {};
    }
}

/**
 * Dev server only (never live, where it would hand out trophies): `?trophies=all` unlocks all 40 (the celebration counts
 * as seen), `?trophies=almost` unlocks all but "Two Sides" so switching Profile ↔ IDE earns the last one and plays the
 * real celebration, `?trophies=reset` locks them all again. Unlock times are spread over the last 2 hours.
 */
function devTrophies() {
    if (!import.meta.env.DEV) return;
    const mode = new URLSearchParams(window.location.search).get("trophies");
    if (!mode) return;
    const now = Date.now();
    const ids = LIST.map((a) => a.id).filter((id) => mode !== "almost" || id !== "two-sides");
    const step = (2 * 3600_000) / ids.length;
    try {
        if (mode === "reset") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, Math.round(now - (ids.length - i) * step)]))));
        if (mode === "all") localStorage.setItem(CELEBRATED_KEY, "1");
        else localStorage.removeItem(CELEBRATED_KEY);
    } catch {
        /* private mode */
    }
}
if (typeof window !== "undefined") devTrophies();

let state: Unlocked = typeof window === "undefined" ? {} : read();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const save = () => {
    try {
        localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
        /* private mode: they just won't stick */
    }
};

export const unlockedCount = (s: Unlocked = state) => Object.keys(s).length;
export const isUnlocked = (id: AchievementId) => state[id] !== undefined;

/** Unlocks an achievement and announces it; does nothing if it was already unlocked */
export function unlock(id: AchievementId) {
    if (state[id] !== undefined || !ACHIEVEMENT_BY_ID[id]) return;
    state = { ...state, [id]: Date.now() };
    save();
    emit();
    const count = unlockedCount();
    let complete = false;
    if (count === ACHIEVEMENT_TOTAL) {
        try {
            complete = !localStorage.getItem(CELEBRATED_KEY);
            localStorage.setItem(CELEBRATED_KEY, "1");
        } catch {
            complete = true;
        }
    }
    window.dispatchEvent(new CustomEvent<AchievementUnlock>(ACHIEVEMENT_EVENT, { detail: { id, count, complete } }));
}

/** Locks them all again (the panel's Reset); the celebration can play again too */
export function resetAchievements() {
    state = {};
    try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(CELEBRATED_KEY);
    } catch {
        /* nothing stored anyway */
    }
    emit();
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    // Another tab unlocked or reset some
    const onStorage = (e: StorageEvent) => {
        if (e.key !== KEY && e.key !== null) return;
        state = read();
        l();
    };
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
    };
};

/** The unlocked ids with their times; re-renders on every unlock or reset */
export const useAchievements = () => useSyncExternalStore(subscribe, () => state, () => state);

/** A plain-text list (terminal and console): ✓ or 🔒, title (??? while locked), how or hint */
export function achievementLines(s: Unlocked = state) {
    return ACHIEVEMENTS.map((a) => {
        const at = s[a.id as AchievementId];
        return { done: at !== undefined, title: at !== undefined ? a.title : "???", text: at !== undefined ? a.how : a.hint, at };
    });
}

declare global {
    interface Window {
        /** Typed in the browser console: prints the achievements as a table */
        achievements?: () => string;
    }
}

/** window.achievements(), mentioned by the console greeting */
export function installConsoleAchievements() {
    window.achievements = () => {
        console.table(
            achievementLines().map((l) => ({ found: l.done ? "✓" : "🔒", achievement: l.title, "how you got it / hint": l.text }))
        );
        return `${unlockedCount()}/${ACHIEVEMENT_TOTAL} easter eggs found`;
    };
}
