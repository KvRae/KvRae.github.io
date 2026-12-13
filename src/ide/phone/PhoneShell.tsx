import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MdAirplanemodeActive, MdBatteryFull, MdDoNotDisturbOn, MdSignalCellularAlt, MdWifi, MdHome, MdMail, MdOutlineHome, MdOutlineMail, MdOutlineRateReview, MdOutlineWork, MdRateReview, MdWork } from "react-icons/md";
import { RiToolsFill, RiToolsLine } from "react-icons/ri";
import PhoneMockup from "../../components/PhoneMockup.tsx";
import { Logo } from "../../components/ui.tsx";
import { spawnRipple } from "../../utils/ripple.ts";
import { startDragScroll } from "../../utils/dragScroll.ts";
import { NavigationBar, NavigationRail, type NavItem } from "./m3.tsx";
import { ShapeDefs } from "./shapes.tsx";
import type { Device } from "../devices.ts";
import type { AppId } from "../apps.ts";
import { type PhoneNav, PhoneNavContext, type PhoneTab } from "./nav.ts";
import { screenScale } from "../../utils/screenScale.ts";
import { type DevOptions, loadDev, loadQs, type QuickSettings, RAGE_TAPS, RAGE_WINDOW_MS, reducedMotion, saveDev, saveQs, type ShortcutMenu, STRICT_JOKES } from "./eggs.ts";
import { AnrDialog, DeveloperOptionsScreen, NotificationShade, OfflineBanner, ShortcutsPopup, type ShortcutsAt, StrictFlash, Toast } from "./eggs.tsx";

const NAV_ITEMS: NavItem[] = [
    { tab: "home", label: "Home", icon: MdOutlineHome, activeIcon: MdHome },
    { tab: "work", label: "Work", icon: MdOutlineWork, activeIcon: MdWork },
    { tab: "skills", label: "Skills", icon: RiToolsLine, activeIcon: RiToolsFill },
    { tab: "reviews", label: "Reviews", icon: MdOutlineRateReview, activeIcon: MdRateReview },
    { tab: "contact", label: "Contact", icon: MdOutlineMail, activeIcon: MdMail },
];

/** The file each bottom-navigation tab opens */
const TAB_FILE: Record<PhoneTab, string> = {
    home: "about",
    work: "experience",
    skills: "gradle",
    reviews: "strings",
    contact: "manifest",
};

const THEME_KEY = "kvrae-phone-theme";
let lastLaunchShown = 0; // survives remounts, so a launch plays once

/** Screen names for "Don't keep activities" (tab screens; detail screens use their file id) */
const TAB_TITLE: Record<PhoneTab, string> = { home: "Home", work: "Experience", skills: "Skills", reviews: "Reviews", contact: "Contact" };
const activityName = (key: string, tab: PhoneTab, detail: boolean) => {
    const base = detail ? key.replace(/^project-/, "") : TAB_TITLE[tab];
    return `${base.charAt(0).toUpperCase()}${base.slice(1)}Activity`;
};

interface PhoneShellProps {
    /** Changes whenever another screen is shown; restarts the screen transition */
    screenKey: string;
    tab: PhoneTab;
    /** Detail screens slide in over their tab and hide the navigation bar */
    detail: boolean;
    onOpen: (fileId: string) => void;
    onFeedback: () => void;
    onRunApp: (id: AppId) => void;
    device: Device;
    /** Bumped by Run: plays the app launch screen */
    launchKey: number;
    /** Opens a file with its code in view (long-press "See the code") */
    onShowCode: (fileId: string) => void;
    children: ReactNode;
}

/** The persistent Material 3 app around every screen: frame, theme, navigation bar, ripples, launch screen. */
export default function PhoneShell({ screenKey, tab, detail, onOpen, onFeedback, onRunApp, device, launchKey, onShowCode, children }: PhoneShellProps) {
    const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark"));
    const [launching, setLaunching] = useState(false);

    useEffect(() => {
        if (!launchKey || launchKey === lastLaunchShown) return;
        lastLaunchShown = launchKey;
        setLaunching(true);
    }, [launchKey]);

    const toggleTheme = useCallback(() => {
        setTheme((t) => {
            const next = t === "dark" ? "light" : "dark";
            localStorage.setItem(THEME_KEY, next);
            return next;
        });
    }, []);

    /* ---------- Easter eggs (eggs.ts / eggs.tsx) ---------- */

    const screenRef = useRef<HTMLDivElement>(null);

    // Toast: one at a time, the newest wins
    const [toastMsg, setToastMsg] = useState<{ text: string; id: number } | null>(null);
    const toast = useCallback((text: string) => setToastMsg((t) => ({ text, id: (t?.id ?? 0) + 1 })), []);
    useEffect(() => {
        if (!toastMsg) return;
        const id = setTimeout(() => setToastMsg(null), 2400);
        return () => clearTimeout(id);
    }, [toastMsg]);

    // Developer options
    const [dev, setDevState] = useState<DevOptions>(loadDev);
    const setDev = useCallback((patch: Partial<DevOptions>) => {
        setDevState((d) => {
            const next = { ...d, ...patch };
            saveDev(next);
            return next;
        });
    }, []);
    const [devOpen, setDevOpen] = useState(false);
    const openDevOptions = useCallback(() => setDevOpen(true), []);
    const closeDevOptions = () => {
        setDevOpen(false);
        if (dev.dontKeep) toast("DeveloperOptionsActivity destroyed");
    };

    // Don't keep activities: leaving a screen destroys it (its state is gone; the toast says so)
    const prevScreen = useRef({ key: screenKey, tab, detail });
    useEffect(() => {
        const prev = prevScreen.current;
        if (prev.key === screenKey) return;
        prevScreen.current = { key: screenKey, tab, detail };
        setDevOpen(false);
        if (dev.dontKeep) toast(`${activityName(prev.key, prev.tab, prev.detail)} destroyed`);
    }, [screenKey, tab, detail, dev.dontKeep, toast]);

    // Animator duration scale: every CSS animation and transition on the screen plays slower
    useEffect(() => {
        const screen = screenRef.current;
        if (!screen) return;
        const rate = 1 / dev.animScale;
        const apply = (animations: Animation[]) =>
            animations.forEach((a) => {
                if (a.playbackRate !== rate) a.updatePlaybackRate(rate);
            });
        apply(screen.getAnimations({ subtree: true }));
        if (rate === 1) return;
        const onStart = (e: Event) => apply((e.target as Element).getAnimations());
        screen.addEventListener("animationstart", onStart, true);
        screen.addEventListener("transitionrun", onStart, true);
        return () => {
            screen.removeEventListener("animationstart", onStart, true);
            screen.removeEventListener("transitionrun", onStart, true);
        };
    }, [dev.animScale]);

    // Show taps: a dot follows each pointer while it's down
    useEffect(() => {
        const screen = screenRef.current;
        if (!screen || !dev.taps) return;
        const onDown = (e: PointerEvent) => {
            const rect = screen.getBoundingClientRect();
            const scale = screenScale(screen);
            const dot = document.createElement("span");
            dot.className = "egg-phone-tap";
            const place = (ev: PointerEvent) => {
                dot.style.left = `${(ev.clientX - rect.left) / scale}px`;
                dot.style.top = `${(ev.clientY - rect.top) / scale}px`;
            };
            place(e);
            screen.appendChild(dot);
            const move = (ev: PointerEvent) => ev.pointerId === e.pointerId && place(ev);
            const up = (ev: PointerEvent) => {
                if (ev.pointerId !== e.pointerId) return;
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
                window.removeEventListener("pointercancel", up);
                dot.classList.add("is-up");
                setTimeout(() => dot.remove(), 320);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
            window.addEventListener("pointercancel", up);
        };
        screen.addEventListener("pointerdown", onDown, true);
        return () => {
            screen.removeEventListener("pointerdown", onDown, true);
            screen.querySelectorAll(".egg-phone-tap").forEach((d) => d.remove());
        };
    }, [dev.taps]);

    // Quick settings (notification shade)
    const [qs, setQsState] = useState<QuickSettings>(loadQs);
    const setQs = useCallback((patch: Partial<QuickSettings>) => {
        setQsState((q) => {
            const next = { ...q, ...patch };
            saveQs(next);
            return next;
        });
    }, []);
    const [shadeOpen, setShadeOpen] = useState(false);
    const [shadePull, setShadePull] = useState<number | null>(null);
    // Drag down from the status bar (or click it) to open the shade
    const onStatusBarPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || shadeOpen) return;
        e.stopPropagation();
        e.preventDefault();
        const scale = screenScale(e.currentTarget);
        const startY = e.clientY;
        let pull = 0;
        let dragging = false;
        const move = (ev: PointerEvent) => {
            pull = Math.max(0, (ev.clientY - startY) / scale);
            if (pull > 6) dragging = true;
            if (dragging) setShadePull(pull);
        };
        const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            setShadePull(null);
            if (!dragging || pull > 40) setShadeOpen(true);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
    };

    // Strict mode: the screen edge flashes red now and then, with a complaint (Do not disturb keeps it quiet)
    const [strictFlash, setStrictFlash] = useState(0);
    useEffect(() => {
        if (!dev.strict) return;
        let id = 0;
        const schedule = () => {
            id = window.setTimeout(() => {
                setStrictFlash((n) => n + 1);
                if (!qs.dnd) toast(STRICT_JOKES[Math.floor(Math.random() * STRICT_JOKES.length)]);
                schedule();
            }, 6000 + Math.random() * 6000);
        };
        id = window.setTimeout(() => {
            setStrictFlash((n) => n + 1);
            if (!qs.dnd) toast(STRICT_JOKES[0]);
            schedule();
        }, 1500);
        return () => clearTimeout(id);
    }, [dev.strict, qs.dnd, toast]);

    // Rage clicks: too many taps too fast and the app "isn't responding" (not on switches, the shade or dialogs)
    const [anr, setAnr] = useState(false);
    const [closing, setClosing] = useState(false);
    useEffect(() => {
        const screen = screenRef.current;
        if (!screen) return;
        let taps: number[] = [];
        const onDown = (e: PointerEvent) => {
            if ((e.target as Element).closest("[data-egg-calm]")) return;
            taps = taps.filter((t) => e.timeStamp - t < RAGE_WINDOW_MS);
            taps.push(e.timeStamp);
            if (taps.length >= RAGE_TAPS) {
                taps = [];
                setAnr(true);
            }
        };
        screen.addEventListener("pointerdown", onDown, true);
        return () => screen.removeEventListener("pointerdown", onDown, true);
    }, []);
    const finishClose = () => {
        setClosing(false);
        onOpen(TAB_FILE.home);
        setLaunching(true);
    };
    const closeApp = () => {
        setAnr(false);
        setShadeOpen(false);
        setShortcuts(null);
        setDevOpen(false);
        if (reducedMotion()) finishClose();
        else setClosing(true);
    };

    // Long-press shortcuts, positioned in the screen's own pixels under (or above) the pressed icon
    const [shortcuts, setShortcuts] = useState<ShortcutsAt | null>(null);
    const showShortcuts = useCallback((anchor: HTMLElement, menu: ShortcutMenu) => {
        const screen = screenRef.current;
        if (!screen) return;
        const scale = screenScale(screen);
        const s = screen.getBoundingClientRect();
        const a = anchor.getBoundingClientRect();
        const width = 190;
        const left = Math.min(Math.max((a.left - s.left) / scale, 8), screen.offsetWidth - width - 8);
        const below = (a.bottom - s.top) / scale + 6;
        const height = 40 + menu.items.length * 44;
        setShortcuts(
            below + height < screen.offsetHeight - 24
                ? { menu, left, top: below }
                : { menu, left, bottom: screen.offsetHeight - (a.top - s.top) / scale + 6 }
        );
    }, []);

    const showCodeRef = useRef(onShowCode);
    useEffect(() => {
        showCodeRef.current = onShowCode;
    }, [onShowCode]);
    const showCode = useCallback((id: string) => showCodeRef.current(id), []);

    const nav = useMemo<PhoneNav>(
        () => ({
            open: onOpen,
            back: () => onOpen(TAB_FILE[tab]),
            theme,
            toggleTheme,
            feedback: onFeedback,
            runApp: onRunApp,
            showCode,
            toast,
            dev,
            setDev,
            openDevOptions,
            showShortcuts,
        }),
        [onOpen, tab, theme, toggleTheme, onFeedback, onRunApp, showCode, toast, dev, setDev, openDevOptions, showShortcuts]
    );

    const statusIcons = (
        <>
            {qs.dnd && <MdDoNotDisturbOn size={12} />}
            {qs.airplane ? (
                <MdAirplanemodeActive size={13} />
            ) : (
                <>
                    {qs.wifi && <MdWifi size={13} />}
                    <MdSignalCellularAlt size={13} />
                </>
            )}
            <MdBatteryFull size={13} className="rotate-90" />
        </>
    );

    return (
        <PhoneNavContext.Provider value={nav}>
            <PhoneMockup
                themeClass={theme === "dark" ? "m3-dark" : "m3-light"}
                onPointerDown={(e) => {
                    spawnRipple(e);
                    startDragScroll(e);
                }}
                overlay={
                    <>
                        <StrictFlash flash={strictFlash} />
                        <NotificationShade open={shadeOpen} pull={shadePull} onClose={() => setShadeOpen(false)} qs={qs} setQs={setQs} />
                        {shortcuts && <ShortcutsPopup at={shortcuts} onDismiss={() => setShortcuts(null)} />}
                        {anr && <AnrDialog onCloseApp={closeApp} onWait={() => setAnr(false)} />}
                        {toastMsg && <Toast key={toastMsg.id} message={toastMsg.text} />}
                        {launching && (
                            <div
                                className="m3-launch absolute inset-0 z-50 grid place-items-center bg-surface"
                                onAnimationEnd={(e) => e.target === e.currentTarget && setLaunching(false)}
                                aria-hidden
                            >
                                <Logo className="m3-launch-icon h-16 w-16" />
                            </div>
                        )}
                    </>
                }
                device={device}
                className={dev.bounds ? "egg-phone-bounds" : ""}
                screenRef={screenRef}
                statusIcons={statusIcons}
                onStatusBarPointerDown={onStatusBarPointerDown}
                bottomBar={detail || devOpen || device.rail ? undefined : <NavigationBar items={NAV_ITEMS} active={tab} onSelect={(t) => onOpen(TAB_FILE[t])} />}
                sideBar={detail || devOpen || !device.rail ? undefined : <NavigationRail items={NAV_ITEMS} active={tab} onSelect={(t) => onOpen(TAB_FILE[t])} />}
            >
                <ShapeDefs />
                <div
                    className={`flex h-full flex-col ${closing ? "egg-phone-closing" : ""}`}
                    onAnimationEnd={(e) => e.target === e.currentTarget && closing && finishClose()}
                >
                    {qs.airplane && <OfflineBanner />}
                    <div key={screenKey} className={`relative min-h-0 flex-1 ${detail ? "m3-slide-in" : "m3-fade-through"}`}>
                        {children}
                        {devOpen && (
                            <div className="m3-slide-in absolute inset-0 z-30" data-egg-calm>
                                <DeveloperOptionsScreen onBack={closeDevOptions} />
                            </div>
                        )}
                    </div>
                </div>
            </PhoneMockup>
        </PhoneNavContext.Provider>
    );
}
