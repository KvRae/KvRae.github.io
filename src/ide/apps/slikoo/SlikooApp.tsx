import { useCallback, useEffect, useMemo, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import { spawnRipple } from "../../../utils/ripple.ts";
import type { Device } from "../../devices.ts";
import { ForgotPasswordScreen, SignInScreen, SignUpScreen, SplashScreen } from "./auth.tsx";
import { AlertDialog, Celebrate, LoadingDialog, Toast } from "./components.tsx";
import { CategoryScreen, MainScreen, SavedScreen } from "./main.tsx";
import { EditMealScreen, MealDetailsScreen, OrganizeScreen } from "./meal.tsx";
import { AdvancedProfileScreen, EditProfileScreen, ProfileScreen, UpdatePasswordScreen, UserProfileScreen } from "./profile.tsx";
import { INITIAL_STATE, ME, type Route, type Slk, SlkContext, type SlkDialog, type SlkState } from "./state.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: SlkState = INITIAL_STATE;
let lastLaunch = 0;

/**
 * Slikoo (slikoo.kvrae.slikoo) on the emulator, revamped as a culinary meetup app: the Compose app's screens and
 * flows (splash, sign in, 4-step sign up, forgot password, four tabs, table details with booking, the 3-step
 * organizer, profiles, the edit screens) with a new warm design, seat maps, menus and celebrations. People and
 * tables are samples, and nothing is sent anywhere.
 */
export default function SlikooApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<SlkState>(saved);
    const [overlays, setOverlays] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run cold-starts the app at the splash, signed out, with fresh sample data
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setState(INITIAL_STATE);
    }, [launchKey]);

    const route = state.stack[state.stack.length - 1];

    // The splash waits 3 s in the app, a little less here, then sign in
    useEffect(() => {
        if (route.name !== "splash") return;
        const timer = setTimeout(() => setState((s) => ({ ...s, stack: [{ name: "signin" }] })), 2200);
        return () => clearTimeout(timer);
    }, [route.name]);

    const push = useCallback((r: Route) => setState((s) => ({ ...s, stack: [...s.stack, r] })), []);
    const replace = useCallback((r: Route) => setState((s) => ({ ...s, stack: [r], ...(r.name === "main" ? { tab: "Home" as const } : {}) })), []);
    const back = useCallback(() => setState((s) => (s.stack.length > 1 ? { ...s, stack: s.stack.slice(0, -1) } : s)), []);
    const update = useCallback((fn: (s: SlkState) => SlkState) => setState(fn), []);
    const set = useCallback((patch: Partial<SlkState>) => setState((s) => ({ ...s, ...patch })), []);
    const toast = useCallback((text: string) => setState((s) => ({ ...s, toast: { text, key: Date.now() } })), []);
    const celebrate = useCallback((title: string, text: string) => setState((s) => ({ ...s, celebrate: { title, text, key: Date.now() } })), []);
    const toggleSaved = useCallback((id: number) => setState((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] })), []);
    const dialog = useCallback((d: SlkDialog) => setState((s) => ({ ...s, dialog: d })), []);
    const request = useCallback((then: () => void) => {
        setState((s) => ({ ...s, loading: true }));
        setTimeout(() => {
            setState((s) => ({ ...s, loading: false }));
            then();
        }, 700);
    }, []);

    const users = state.users;
    const meals = state.meals;
    const user = useCallback((id: number) => users.find((u) => u.id === id) ?? users[0], [users]);
    const meal = useCallback((id: number) => meals.find((m) => m.id === id), [meals]);
    const me = user(ME);

    const slk = useMemo<Slk>(
        () => ({ state, me, wide: device.rail, overlays, push, replace, back, update, set, toast, celebrate, toggleSaved, dialog, request, user, meal }),
        [state, me, device.rail, overlays, push, replace, back, update, set, toast, celebrate, toggleSaved, dialog, request, user, meal],
    );

    const screen = (() => {
        switch (route.name) {
            case "splash":
                return null;
            case "signin":
                return <SignInScreen />;
            case "signup":
                return <SignUpScreen />;
            case "forgot":
                return <ForgotPasswordScreen />;
            case "main":
                return <MainScreen />;
            case "details":
                return <MealDetailsScreen id={route.id} />;
            case "organize":
                return <OrganizeScreen />;
            case "editMeal":
                return <EditMealScreen id={route.id} />;
            case "category":
                return <CategoryScreen filter={route.filter} />;
            case "profile":
                return <ProfileScreen initialTab={route.tab} />;
            case "saved":
                return <SavedScreen />;
            case "userProfile":
                return <UserProfileScreen id={route.id} />;
            case "editProfile":
                return <EditProfileScreen />;
            case "updatePassword":
                return <UpdatePasswordScreen />;
            case "advanced":
                return <AdvancedProfileScreen />;
        }
    })();

    return (
        <SlkContext.Provider value={slk}>
            <PhoneMockup
                device={device}
                themeClass="slk-light"
                fontClass="font-phone"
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
                <div ref={setOverlays} className="relative h-full bg-surface text-on-surface">
                    <main key={state.stack.length + route.name} className="m3-slide-in h-full">
                        {screen}
                    </main>
                    <AlertDialog />
                    <LoadingDialog />
                    <Celebrate />
                    <Toast />
                </div>
            </PhoneMockup>
        </SlkContext.Provider>
    );
}
