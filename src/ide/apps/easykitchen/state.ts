import { createContext, useContext } from "react";

/** The app's routes (utils/Navigation.kt) */
export type Route =
    | { name: "splash" }
    | { name: "onboarding" }
    | { name: "login" }
    | { name: "register" }
    | { name: "forgot" }
    | { name: "main" }
    | { name: "search" }
    | { name: "details"; id: string }
    | { name: "filtered"; category?: string; ingredients?: string[] }
    | { name: "basket" }
    | { name: "saved" };

/** Bottom navigation tabs (utils/NavItemUtils.kt) */
export type EkTab = "home" | "meals" | "planner" | "chef";

export interface ChatMessage {
    from: "user" | "chef";
    text: string;
}

export interface EkState {
    stack: Route[];
    tab: EkTab;
    loggedIn: boolean;
    onboarded: boolean;
    favorites: string[];
    basket: string[];
    lastViewed: string | null;
    chat: ChatMessage[];
    /** Messages sent today (the app allows 5 a day) */
    sent: number;
}

export const INITIAL_STATE: EkState = {
    stack: [{ name: "splash" }],
    tab: "home",
    loggedIn: false,
    onboarded: false,
    favorites: [],
    basket: [],
    lastViewed: null,
    chat: [],
    sent: 0,
};

export interface Ek {
    state: EkState;
    dark: boolean;
    /** The app's light/dark switch, kept across Runs */
    toggleTheme: () => void;
    /** Foldable/tablet: navigation rail instead of the bottom bar (M3 adaptive navigation) */
    wide: boolean;
    push: (route: Route) => void;
    /** Clears the back stack (popUpTo inclusive) */
    replace: (route: Route) => void;
    back: () => void;
    update: (fn: (s: EkState) => EkState) => void;
    toggleFavorite: (id: string) => void;
    toggleBasket: (ingredient: string) => void;
}

export const EkContext = createContext<Ek | null>(null);

export function useEk() {
    const ek = useContext(EkContext);
    if (!ek) throw new Error("useEk must be used inside EasyKitchenApp");
    return ek;
}
