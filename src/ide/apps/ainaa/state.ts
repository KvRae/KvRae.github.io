import { createContext, useContext } from "react";
import type { Lang, StringKey } from "./strings.ts";

/**
 * navigation/Screen.kt (Support is never wired in the app, so it is left out), plus two screens the mock adds
 * to explain the app: onboarding, and "activating", which walks through what activateProtection() does.
 */
export type AinScreen = "splash" | "onboarding" | "enable" | "activating" | "activated";

/** DnsProtectionLevel */
export type Level = "none" | "low" | "high";

/** PermissionState, in the order the view model asks for them */
export type Permission = "notification" | "vpn" | "overlay" | "accessibility" | "admin";
export const PERMISSION_ORDER: Permission[] = ["notification", "vpn", "overlay", "accessibility", "admin"];

/** UpdateState (the mock only ever finds no update) */
export type Update = "none" | "checking";

/** DialogState in AppActivity: one dialog at a time, Block Apps can stack a confirm dialog */
export type AinDialog =
    | { kind: "first" }
    | { kind: "permission"; permission: Permission }
    | { kind: "block"; confirm?: string }
    | { kind: "report" }
    | { kind: "how" }
    /** Drawer: who we are, and customer service (mock: the app leaves both empty) */
    | { kind: "about" }
    | { kind: "service" };

export interface AinState {
    screen: AinScreen;
    lang: Lang;
    level: Level;
    granted: Permission[];
    /** "عدم حذف التطبيق": also asks for device admin */
    uninstall: boolean;
    blocked: string[];
    update: Update;
    dialog: AinDialog | null;
    /** "off": turning protection off with a code from customer service (mock addition) */
    sheet: "support" | "protect" | "off" | null;
    drawer: boolean;
    /** Snackbar or toast text; the key restarts its animation */
    snack: { text: string; key: number; toast: boolean } | null;
}

export const INITIAL_STATE: AinState = {
    screen: "splash",
    lang: "ar",
    level: "none",
    granted: [],
    uninstall: false,
    blocked: [],
    update: "none",
    dialog: null,
    sheet: null,
    drawer: false,
    snack: null,
};

export interface Ain {
    state: AinState;
    t: (key: StringKey) => string;
    /** Foldable/tablet: wider layouts */
    wide: boolean;
    update: (fn: (s: AinState) => AinState) => void;
    set: (patch: Partial<AinState>) => void;
    showSnack: (text: string, toast?: boolean) => void;
    /** "تفعيل الحماية": level check, then permissions one by one, then the confirmation sheet */
    enableProtection: () => void;
    /** "بدأ الحماية" at the end of the sheet */
    startProtection: () => void;
    /** End of the activation walkthrough */
    finishActivation: () => void;
    /** The code from customer service was entered: protection stops and setup starts over */
    turnOffProtection: () => void;
    toggleLang: () => void;
}

export const AinContext = createContext<Ain | null>(null);

export function useAin() {
    const ain = useContext(AinContext);
    if (!ain) throw new Error("useAin must be used inside AinaaApp");
    return ain;
}

/** DNS servers per level (DnsProtectionLevel) */
export const DNS: Record<Exclude<Level, "none">, [string, string]> = {
    high: ["185.228.168.168", "185.228.169.168"],
    low: ["16.24.111.209", "16.24.202.94"],
};
