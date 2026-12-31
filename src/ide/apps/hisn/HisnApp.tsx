import { useCallback, useEffect, useMemo, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import { spawnRipple } from "../../../utils/ripple.ts";
import type { Device } from "../../devices.ts";
import { ChoiceScreen, CoverScreen, PrayersScreen, StopScreen } from "./deep.tsx";
import { TabBar, TabRail, MainScreen } from "./main.tsx";
import { LayerScreen, SampleScreen, SitesScreen, StrictScreen, WaitScreen } from "./pages.tsx";
import { ExplainScreen, SetupScreen, SplashScreen, SystemScreen, WelcomeScreen } from "./setup.tsx";
import { type Hisn, HisnContext, type HisnState, INITIAL_STATE, type Layer } from "./state.ts";
import { translate } from "./strings.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: HisnState = INITIAL_STATE;
let lastLaunch = 0;
const LANG_KEY = "kvrae-hisn-lang";

const SCREENS = {
    splash: () => null,
    welcome: WelcomeScreen,
    explain: ExplainScreen,
    setup: SetupScreen,
    system: SystemScreen,
    main: MainScreen,
    layer: LayerScreen,
    strict: StrictScreen,
    sites: SitesScreen,
    wait: WaitScreen,
    sample: SampleScreen,
    cover: CoverScreen,
    stop: StopScreen,
    prayers: PrayersScreen,
    choice: ChoiceScreen,
};

/** Screens on the deep ground, where the bars are deep too */
const DEEP = new Set<HisnState["screen"]>(["splash", "welcome", "cover", "stop", "prayers", "choice"]);

/**
 * Web demo of Hisn Al-Basar (com.kvrae.hisn), run on the emulator from the run-configuration menu. Same texts, colours
 * and flows as the Compose app, in Arabic (its default) or English. Permissions and detections are simulated: nothing
 * on the visitor's screen is looked at, and nothing is sent. No people are shown, not even drawn ones.
 */
export default function HisnApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<HisnState>(() => ({ ...saved, lang: localStorage.getItem(LANG_KEY) === "en" ? "en" : saved.lang }));
    // The app follows the system theme: here, the emulator's (shared with the portfolio app)
    const dark = localStorage.getItem("kvrae-phone-theme") === "dark";

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run installs it fresh, and keeps the language the visitor picked
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setState((s) => ({ ...INITIAL_STATE, lang: s.lang }));
    }, [launchKey]);

    useEffect(() => {
        if (state.screen !== "splash") return;
        const timer = setTimeout(() => setState((s) => ({ ...s, screen: "welcome" })), 1700);
        return () => clearTimeout(timer);
    }, [state.screen]);

    const t = useMemo(() => translate(state.lang), [state.lang]);
    const set = useCallback((patch: Partial<HisnState>) => setState((s) => ({ ...s, ...patch })), []);
    const go = useCallback((screen: HisnState["screen"]) => setState((s) => ({ ...s, screen })), []);
    const addLayer = useCallback((layer: Layer) => setState((s) => ({ ...s, screen: "main", tab: "home", layers: s.layers.includes(layer) ? s.layers : [...s.layers, layer] })), []);
    const toggleLang = useCallback(
        () =>
            setState((s) => {
                const lang = s.lang === "ar" ? "en" : "ar";
                localStorage.setItem(LANG_KEY, lang);
                return { ...s, lang };
            }),
        [],
    );
    const hisn = useMemo<Hisn>(() => ({ state, t, set, go, addLayer, toggleLang }), [state, t, set, go, addLayer, toggleLang]);

    const Screen = SCREENS[state.screen];
    const main = state.screen === "main";
    const deep = DEEP.has(state.screen);

    return (
        <HisnContext.Provider value={hisn}>
            <PhoneMockup
                device={device}
                themeClass={`${dark ? "hsn-dark" : "hsn-light"} ${deep ? "hsn-deep" : main ? "hsn-main" : ""}`}
                fontClass="font-readex"
                onPointerDown={(e) => {
                    spawnRipple(e);
                    startDragScroll(e);
                }}
                bottomBar={main && !device.rail && <TabBar />}
                sideBar={main && device.rail && <TabRail />}
                overlay={
                    state.screen === "splash" && (
                        <div className="absolute inset-0 z-50">
                            <SplashScreen />
                        </div>
                    )
                }
            >
                <div dir={state.lang === "ar" ? "rtl" : "ltr"} lang={state.lang} key={state.screen} className="m3-fade-through absolute inset-0">
                    <Screen />
                </div>
            </PhoneMockup>
        </HisnContext.Provider>
    );
}
