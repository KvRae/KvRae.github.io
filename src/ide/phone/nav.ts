import type { AppId } from "../apps.ts";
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
}

export const PhoneNavContext = createContext<PhoneNav | null>(null);

export function usePhone() {
    const nav = useContext(PhoneNavContext);
    if (!nav) throw new Error("usePhone must be used inside PhoneShell");
    return nav;
}
