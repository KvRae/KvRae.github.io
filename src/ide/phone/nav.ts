import type { AppId } from "../apps.ts";
import type { DevOptions, ShortcutMenu } from "./eggs.ts";
import { createContext, useContext } from "react";

export type PhoneTab = "home" | "work" | "skills" | "reviews" | "contact";

export interface PhoneNav {
    open: (fileId: string) => void;
    back: () => void;
    theme: "dark" | "light";
    toggleTheme: () => void;
    feedback: () => void;
    /** Builds and runs another app on the emulator (run configuration) */
    runApp: (id: AppId) => void;
    /** Opens a file with its code in view (switches the editor out of Design) */
    showCode: (fileId: string) => void;
    /** Android-style toast at the bottom of the screen */
    toast: (message: string) => void;
    /** Developer options (unlocked from About's Build number) */
    dev: DevOptions;
    setDev: (patch: Partial<DevOptions>) => void;
    openDevOptions: () => void;
    /** Long-press shortcuts popup, anchored to an element on the screen */
    showShortcuts: (anchor: HTMLElement, menu: ShortcutMenu) => void;
    /** Material You: the wallpaper id (you.ts) behind Home, whose seed colours the phone */
    wallpaper: string;
    /** Opens the "Wallpaper & style" sheet (long press on an empty part of Home) */
    openWallpaper: () => void;
}

export const PhoneNavContext = createContext<PhoneNav | null>(null);

export function usePhone() {
    const nav = useContext(PhoneNavContext);
    if (!nav) throw new Error("usePhone must be used inside PhoneShell");
    return nav;
}
