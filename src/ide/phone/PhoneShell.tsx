import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { MdHome, MdMail, MdOutlineHome, MdOutlineMail, MdOutlineRateReview, MdOutlineWork, MdRateReview, MdWork } from "react-icons/md";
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
    children: ReactNode;
}

/** The persistent Material 3 app around every screen: frame, theme, navigation bar, ripples, launch screen. */
export default function PhoneShell({ screenKey, tab, detail, onOpen, onFeedback, onRunApp, device, launchKey, children }: PhoneShellProps) {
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

    const nav = useMemo<PhoneNav>(
        () => ({ open: onOpen, back: () => onOpen(TAB_FILE[tab]), theme, toggleTheme, feedback: onFeedback, runApp: onRunApp }),
        [onOpen, tab, theme, toggleTheme, onFeedback, onRunApp]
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
                    launching && (
                        <div
                            className="m3-launch absolute inset-0 z-50 grid place-items-center bg-surface"
                            onAnimationEnd={(e) => e.target === e.currentTarget && setLaunching(false)}
                            aria-hidden
                        >
                            <Logo className="m3-launch-icon h-16 w-16" />
                        </div>
                    )
                }
                device={device}
                bottomBar={detail || device.rail ? undefined : <NavigationBar items={NAV_ITEMS} active={tab} onSelect={(t) => onOpen(TAB_FILE[t])} />}
                sideBar={detail || !device.rail ? undefined : <NavigationRail items={NAV_ITEMS} active={tab} onSelect={(t) => onOpen(TAB_FILE[t])} />}
            >
                <ShapeDefs />
                <div key={screenKey} className={`h-full ${detail ? "m3-slide-in" : "m3-fade-through"}`}>
                    {children}
                </div>
            </PhoneMockup>
        </PhoneNavContext.Provider>
    );
}
