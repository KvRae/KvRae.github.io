import { useCallback, useEffect, useMemo, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import { spawnRipple } from "../../../utils/ripple.ts";
import type { Device } from "../../devices.ts";
import {
    AboutDialog,
    BlockAppDialog,
    CustomerServiceDialog,
    Drawer,
    EnableProtectionScreen,
    FirstTimeDialog,
    HowItWorksDialog,
    PermissionDialog,
    ProtectionActivatedScreen,
    ProtectSheet,
    ReportProblemDialog,
    Snack,
    SplashScreen,
    SupportSheet,
    TopBar,
} from "./screens.tsx";
import { ActivatingScreen, OnboardingScreen, TurnOffSheet } from "./flow.tsx";
import { translate } from "./strings.ts";
import { type Ain, AinContext, type AinState, INITIAL_STATE, PERMISSION_ORDER } from "./state.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: AinState = INITIAL_STATE;
let lastLaunch = 0;
const LANG_KEY = "kvrae-ainaa-lang";

/**
 * Web mock of Ainan Salsabila (com.mafazaa.ainaa), run on the emulator from the run-configuration menu.
 * Same screens, texts, colors and layout as the Compose app, in Arabic (RTL, the app's default) or English (from
 * its values/strings.xml). The mock adds an onboarding, a "what happens in the background" note on each permission
 * and a walkthrough of the activation. Permissions are granted from the dialogs, and nothing is blocked or sent.
 */
export default function AinaaApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<AinState>(() => ({ ...saved, lang: localStorage.getItem(LANG_KEY) === "en" ? "en" : saved.lang }));
    // The app follows the system theme: here, the emulator's (shared with the portfolio app); light by default
    const dark = localStorage.getItem("kvrae-phone-theme") === "dark";

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run installs it fresh: splash, then the first-run notice. Protection only turns off with a code
    // from customer service (the mock's turn-off sheet), so a Run is the quick way back to the setup flow.
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        // A fresh install keeps the language the visitor picked
        setState((s) => ({ ...INITIAL_STATE, lang: s.lang }));
    }, [launchKey]);

    // The splash stays up while the app loads (3 s in the app, shorter here), then the mock's onboarding
    useEffect(() => {
        if (state.screen !== "splash") return;
        const timer = setTimeout(() => setState((s) => ({ ...s, screen: "onboarding" })), 1800);
        return () => clearTimeout(timer);
    }, [state.screen]);

    const t = useMemo(() => translate(state.lang), [state.lang]);

    const update = useCallback((fn: (s: AinState) => AinState) => setState(fn), []);
    const set = useCallback((patch: Partial<AinState>) => setState((s) => ({ ...s, ...patch })), []);
    const showSnack = useCallback((text: string, toast = false) => setState((s) => ({ ...s, snack: { text, toast, key: Date.now() } })), []);

    const enableProtection = useCallback(
        () =>
            setState((s) => {
                if (s.level === "none") return { ...s, snack: { text: translate(s.lang)("pickLevelFirst"), toast: false, key: Date.now() } };
                const missing = PERMISSION_ORDER.find((p) => p !== "admin" && !s.granted.includes(p));
                if (missing) return { ...s, dialog: { kind: "permission", permission: missing } };
                return { ...s, sheet: "protect" };
            }),
        [],
    );

    const startProtection = useCallback(
        () =>
            setState((s) => {
                if (s.uninstall && !s.granted.includes("admin")) return { ...s, sheet: null, dialog: { kind: "permission", permission: "admin" } };
                // The walkthrough of activateProtection() runs, then the activated screen
                return { ...s, sheet: null, dialog: null, screen: "activating" };
            }),
        [],
    );

    const finishActivation = useCallback(
        () => setState((s) => ({ ...s, screen: "activated", snack: { text: translate(s.lang)("activatedToast"), toast: true, key: Date.now() } })),
        [],
    );

    const turnOffProtection = useCallback(
        () =>
            setState((s) => ({
                ...s,
                screen: "enable",
                level: "none",
                uninstall: false,
                blocked: [],
                sheet: null,
                snack: { text: translate(s.lang)("protectionOff"), toast: true, key: Date.now() },
            })),
        [],
    );

    const toggleLang = useCallback(
        () =>
            setState((s) => {
                const lang = s.lang === "ar" ? "en" : "ar";
                localStorage.setItem(LANG_KEY, lang);
                return { ...s, lang };
            }),
        [],
    );

    const wide = device.rail;
    const ain = useMemo<Ain>(
        () => ({ state, t, wide, update, set, showSnack, enableProtection, startProtection, finishActivation, turnOffProtection, toggleLang }),
        [state, t, wide, update, set, showSnack, enableProtection, startProtection, finishActivation, turnOffProtection, toggleLang],
    );
    const fullScreen = state.screen === "onboarding" || state.screen === "activating";
    const dialog = state.dialog;

    return (
        <AinContext.Provider value={ain}>
            <PhoneMockup
                device={device}
                themeClass={dark ? "ain-dark" : "ain-light"}
                fontClass="font-messiri"
                onPointerDown={(e) => {
                    spawnRipple(e);
                    startDragScroll(e);
                }}
                overlay={
                    state.screen === "splash" && (
                        <div className="absolute inset-0 z-50">
                            <SplashScreen />
                        </div>
                    )
                }
            >
                <div dir={state.lang === "ar" ? "rtl" : "ltr"} lang={state.lang} className="relative flex h-full flex-col bg-surface text-on-surface">
                    {!fullScreen && <TopBar />}
                    <main key={state.screen} className="m3-fade-through min-h-0 flex-1">
                        {state.screen === "onboarding" ? (
                            <OnboardingScreen />
                        ) : state.screen === "activating" ? (
                            <ActivatingScreen />
                        ) : state.screen === "activated" ? (
                            <ProtectionActivatedScreen />
                        ) : (
                            <EnableProtectionScreen />
                        )}
                    </main>
                    {state.sheet === "support" && <SupportSheet />}
                    {state.sheet === "protect" && <ProtectSheet />}
                    {state.sheet === "off" && <TurnOffSheet />}
                    {state.drawer && <Drawer />}
                    {dialog?.kind === "first" && <FirstTimeDialog />}
                    {dialog?.kind === "permission" && <PermissionDialog key={dialog.permission} permission={dialog.permission} />}
                    {dialog?.kind === "block" && <BlockAppDialog confirm={dialog.confirm} />}
                    {dialog?.kind === "report" && <ReportProblemDialog />}
                    {dialog?.kind === "how" && <HowItWorksDialog />}
                    {dialog?.kind === "about" && <AboutDialog />}
                    {dialog?.kind === "service" && <CustomerServiceDialog />}
                    <Snack />
                </div>
            </PhoneMockup>
        </AinContext.Provider>
    );
}
