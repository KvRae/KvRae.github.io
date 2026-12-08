import { useCallback, useEffect, useMemo, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import { spawnRipple } from "../../../utils/ripple.ts";
import type { Device } from "../../devices.ts";
import { ForgotPasswordScreen, LoginScreen, OnboardingScreen, RegisterScreen, SplashScreen } from "./AuthScreens.tsx";
import { BasketScreen, FilteredMealsScreen, MealDetailsScreen, SavedMealsScreen, SearchScreen } from "./DetailScreens.tsx";
import { MainShell } from "./MainScreens.tsx";
import { type Ek, EkContext, type EkState, INITIAL_STATE, type Route } from "./state.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: EkState = INITIAL_STATE;
let lastLaunch = 0;
const THEME_KEY = "kvrae-easykitchen-theme";

function renderRoute(route: Route) {
    switch (route.name) {
        case "splash":
            return null; // drawn over the whole screen, status bar included
        case "onboarding":
            return <OnboardingScreen />;
        case "login":
            return <LoginScreen />;
        case "register":
            return <RegisterScreen />;
        case "forgot":
            return <ForgotPasswordScreen />;
        case "main":
            return <MainShell />;
        case "search":
            return <SearchScreen />;
        case "details":
            return <MealDetailsScreen id={route.id} />;
        case "filtered":
            return <FilteredMealsScreen category={route.category} ingredients={route.ingredients} />;
        case "basket":
            return <BasketScreen />;
        case "saved":
            return <SavedMealsScreen />;
    }
}

/**
 * Web mock of Easy Kitchen (com.kvrae.easykitchen), run on the emulator from the run-configuration menu.
 * Same screens, texts, colors and flows as the Compose app, with sample recipes from TheMealDB.
 */
export default function EasyKitchenApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<EkState>(saved);
    const [motion, setMotion] = useState<"push" | "replace" | "back">("replace");
    // The app's own theme switch (drawer and Home top bar) wins; until it is used, the app follows the
    // system theme: here, the emulator's (shared with the portfolio app); light by default
    const [ownTheme, setOwnTheme] = useState(() => localStorage.getItem(THEME_KEY));
    const dark = (ownTheme ?? localStorage.getItem("kvrae-phone-theme")) === "dark";
    const toggleTheme = useCallback(() => {
        const next = dark ? "light" : "dark";
        localStorage.setItem(THEME_KEY, next);
        setOwnTheme(next);
    }, [dark]);

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run cold-starts the app: splash first, and a fresh daily chat allowance
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setMotion("replace");
        setState((s) => ({ ...s, stack: [{ name: "splash" }], sent: 0, chat: [] }));
    }, [launchKey]);

    const update = useCallback((fn: (s: EkState) => EkState) => setState(fn), []);
    const push = useCallback((route: Route) => {
        setMotion("push");
        setState((s) => ({ ...s, stack: [...s.stack, route] }));
    }, []);
    const replace = useCallback((route: Route) => {
        setMotion("replace");
        setState((s) => ({ ...s, stack: [route] }));
    }, []);
    const back = useCallback(() => {
        setMotion("back");
        setState((s) => (s.stack.length > 1 ? { ...s, stack: s.stack.slice(0, -1) } : s));
    }, []);
    const toggleFavorite = useCallback((id: string) => setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })), []);
    const toggleBasket = useCallback((name: string) => setState((s) => ({ ...s, basket: s.basket.includes(name) ? s.basket.filter((b) => b !== name) : [...s.basket, name] })), []);

    const wide = device.rail;
    const ek = useMemo<Ek>(() => ({ state, dark, toggleTheme, wide, push, replace, back, update, toggleFavorite, toggleBasket }), [state, dark, toggleTheme, wide, push, replace, back, update, toggleFavorite, toggleBasket]);
    const route = state.stack[state.stack.length - 1];
    const screenKey = `${state.stack.length}-${route.name}-${"id" in route ? route.id : ""}`;

    return (
        <EkContext.Provider value={ek}>
            <PhoneMockup
                device={device}
                themeClass={dark ? "ek-dark" : "ek-light"}
                fontClass="font-poppins"
                onPointerDown={(e) => {
                    spawnRipple(e);
                    startDragScroll(e);
                }}
                overlay={
                    route.name === "splash" && (
                        <div className="absolute inset-0 z-50">
                            <SplashScreen />
                        </div>
                    )
                }
            >
                <div key={screenKey} className={`h-full ${motion === "push" ? "m3-slide-in" : motion === "back" ? "ek-back-in" : "m3-fade-through"}`}>
                    {renderRoute(route)}
                </div>
            </PhoneMockup>
        </EkContext.Provider>
    );
}
