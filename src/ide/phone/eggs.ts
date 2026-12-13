import { type MouseEvent, type PointerEvent, useRef } from "react";
import type { IconType } from "react-icons";
import { screenScale } from "../../utils/screenScale.ts";

/*
 * State and helpers for the phone's easter eggs (Developer options, the notification shade, the "isn't responding"
 * dialog and the app shortcuts popup). The components are in eggs.tsx, the wiring in PhoneShell.
 */

/* ---------- Developer options ---------- */

export type AnimScale = 1 | 5 | 10;

export interface DevOptions {
    /** Unlocked by tapping Build number 7 times */
    unlocked: boolean;
    bounds: boolean;
    animScale: AnimScale;
    taps: boolean;
    dontKeep: boolean;
    strict: boolean;
}

const DEV_KEY = "kvrae-dev-options";
export const DEV_OFF: DevOptions = { unlocked: false, bounds: false, animScale: 1, taps: false, dontKeep: false, strict: false };

export function loadDev(): DevOptions {
    try {
        const saved = JSON.parse(localStorage.getItem(DEV_KEY) ?? "null") as Partial<DevOptions> | null;
        if (!saved) return DEV_OFF;
        const merged = { ...DEV_OFF, ...saved };
        if (![1, 5, 10].includes(merged.animScale)) merged.animScale = 1;
        return merged;
    } catch {
        return DEV_OFF;
    }
}

export const saveDev = (dev: DevOptions) => localStorage.setItem(DEV_KEY, JSON.stringify(dev));

/** Taps on Build number before Developer options unlock, as on Android */
export const BUILD_TAPS = 7;

/** The toast for one more tap; `count` taps so far */
export function buildTapToast(count: number): string | null {
    const left = BUILD_TAPS - count;
    if (left <= 0) return "You are now a developer!";
    if (left > 4) return null;
    return `You are now ${left} ${left === 1 ? "step" : "steps"} away from being a developer.`;
}

/** Strict mode's complaints, one per red flash */
export const STRICT_JOKES = [
    "StrictMode: slow work on the main thread",
    "StrictMode: disk read on the UI thread (it was a coffee order)",
    "StrictMode: leaked a closable resource: one sock",
    "StrictMode: network on the main thread: refreshing the inbox again",
    "StrictMode: untagged socket. It's shy.",
];

/* ---------- Quick settings and notifications ---------- */

export interface QuickSettings {
    airplane: boolean;
    wifi: boolean;
    dnd: boolean;
}

const QS_KEY = "kvrae-phone-qs";
const QS_DEFAULT: QuickSettings = { airplane: false, wifi: true, dnd: false };

export function loadQs(): QuickSettings {
    try {
        return { ...QS_DEFAULT, ...(JSON.parse(localStorage.getItem(QS_KEY) ?? "null") as Partial<QuickSettings> | null) };
    } catch {
        return QS_DEFAULT;
    }
}

export const saveQs = (qs: QuickSettings) => localStorage.setItem(QS_KEY, JSON.stringify(qs));

export interface PhoneNotification {
    id: string;
    app: string;
    title: string;
    text: string;
    time: string;
}

export const NOTIFICATIONS: PhoneNotification[] = [
    { id: "build", app: "Build", title: "Build successful (on the 4th try)", text: "0 errors, 47 warnings, 1 very relieved developer.", time: "12 min ago" },
    { id: "recruiter", app: "Profile", title: "A recruiter viewed your profile", text: "They spent a while on Experience. Good sign.", time: "now" },
    { id: "gradle", app: "Gradle", title: "Gradle sync finished", text: "Everything is in sync. For now.", time: "3 hours ago" },
    { id: "coffee", app: "Coffee", title: "Coffee level low", text: "Refill recommended before the next refactor.", time: "yesterday" },
];

/* ---------- App shortcuts (long-press on a Home icon) ---------- */

export interface Shortcut {
    icon: IconType;
    label: string;
    onClick: () => void;
}

export interface ShortcutMenu {
    title: string;
    items: Shortcut[];
}

const LONG_PRESS_MS = 450;
const LONG_PRESS_SLOP = 8; // phone px of movement that cancels the hold

/**
 * Long press with pointer events (touch, pen and mouse): fires after a ~450 ms hold, cancelled by moving (so drag
 * scrolling still works) or lifting. The click that ends a long press is swallowed; a normal tap still clicks.
 */
export function useLongPress<T extends HTMLElement>(onLongPress: (el: T, at: { x: number; y: number }) => void, options?: { ignore?: string }) {
    const timer = useRef(0);
    const start = useRef<{ x: number; y: number } | null>(null);
    const fired = useRef(false);

    const cancel = () => {
        window.clearTimeout(timer.current);
        start.current = null;
    };

    return {
        onPointerDown: (e: PointerEvent<T>) => {
            fired.current = false;
            window.clearTimeout(timer.current);
            start.current = null;
            if (e.button !== 0) return;
            // Presses on these (e.g. buttons with their own long press) are left alone
            if (options?.ignore && (e.target as Element).closest(options.ignore)) return;
            const at = { x: e.clientX, y: e.clientY };
            start.current = at;
            const el = e.currentTarget;
            timer.current = window.setTimeout(() => {
                start.current = null;
                fired.current = true;
                navigator.vibrate?.(12);
                onLongPress(el, at);
            }, LONG_PRESS_MS);
        },
        onPointerMove: (e: PointerEvent<T>) => {
            if (!start.current) return;
            // On-screen pixels back to the phone's own, when the emulator is zoomed to fit
            const moved = Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) / screenScale(e.currentTarget);
            if (moved > LONG_PRESS_SLOP) cancel();
        },
        onPointerUp: cancel,
        onPointerCancel: cancel,
        onPointerLeave: cancel,
        onClickCapture: (e: MouseEvent<T>) => {
            if (!fired.current) return;
            fired.current = false;
            e.preventDefault();
            e.stopPropagation();
        },
        onContextMenu: (e: MouseEvent<T>) => e.preventDefault(),
    };
}

/* ---------- Rage clicks ---------- */

/** Taps within RAGE_WINDOW_MS that make the app "not respond" */
export const RAGE_TAPS = 8;
export const RAGE_WINDOW_MS = 1500;

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
