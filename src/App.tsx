import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import CursorCrumbs from "./ide/ui/CursorCrumbs.tsx";
import CatCursor from "./overview/CatCursor.tsx";
import PizzaCursor from "./ide/ui/PizzaCursor.tsx";
import Toolbar from "./ide/ui/Toolbar.tsx";
import { APP_BY_ID, APP_KEY, type AppId, DEFAULT_APP, type RunApp } from "./ide/apps.ts";
import ProjectTree from "./ide/ui/ProjectTree.tsx";
import { DeviceManagerPanel, GitPanel, GradlePanel, ResourcePanel, type StripeItem, ToolStripe } from "./ide/ui/ToolWindows.tsx";
import { FiActivity, FiDownload, FiFolder, FiHelpCircle, FiImage, FiList, FiMessageSquare, FiRotateCcw, FiSmartphone, FiTerminal, FiTool } from "react-icons/fi";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { about, resumeFileName, resumeUrl } from "./utils/content.ts";
import { VscDebugAlt, VscGitCommit, VscSymbolStructure } from "react-icons/vsc";
import { codeLines, type DebugSession, defaultBreakpoint } from "./ide/debug.ts";
import Editor, { type ViewMode } from "./ide/ui/Editor.tsx";
import BottomPanel, { type BottomTab, type BuildRequest } from "./ide/ui/BottomPanel.tsx";
import StatusBar from "./ide/ui/StatusBar.tsx";
import SplashScreen, { EXIT_MS, LaunchFill, REVEAL_AT, type SplashChoice, SPLASH_BG } from "./ide/ui/SplashScreen.tsx";
import TipsDialog from "./ide/ui/TipsDialog.tsx";
import RewindClock from "./ide/ui/RewindClock.tsx";
import { coverRadius, revealHole, shapeKeyframes } from "./utils/shapeReveal.ts";
import SearchEverywhere from "./ide/ui/SearchEverywhere.tsx";
import { FILE_BY_ID, FILES } from "./ide/files.tsx";
import Overview from "./overview/Overview.tsx";
import FeedbackDialog from "./components/FeedbackDialog.tsx";
import { DEFAULT_DEVICE, type Device, DEVICE_BY_ID, deviceLabel } from "./ide/devices.ts";
import WelcomeDialog, { type ViewChoice } from "./overview/WelcomeDialog.tsx";
import { CatChase, EggToast, FridayDialog, NotFoundScreen } from "./ide/ui/AppEasterEggs.tsx";
import { BirthdayScreen } from "./ide/ui/BirthdayScreen.tsx";
import DebugDuck from "./ide/ui/DebugDuck.tsx";
import { TOAST_EVENT } from "./utils/toast.ts";
import { confirmFriday, markBirthdaySeen, shouldAskFriday, shouldShowBirthday, useKonami } from "./utils/easterEggs.ts";
import Screensaver from "./ide/ui/Screensaver.tsx";
import PipWindow from "./components/PipWindow.tsx";
import PrintResume from "./components/PrintResume.tsx";
import { useTabMissesYou } from "./utils/tabTitle.ts";
import { clockTime, markLateNightGreeted, shouldGreetLateNight } from "./utils/lateNight.ts";
import { trackView } from "./utils/analytics.ts";
import { unlock } from "./utils/achievements.ts";
import AchievementToast from "./components/AchievementToast.tsx";
import BigScreenNotice from "./components/BigScreenNotice.tsx";
import { shouldShowBigScreenNotice } from "./utils/bigScreen.ts";
import AchievementsPanel from "./ide/ui/AchievementsPanel.tsx";
import { MdDevices, MdEmojiEvents } from "react-icons/md";

const BOOTED_KEY = "kvrae-booted"; // session: splash already shown
const FULL_CHOICES: { primary: SplashChoice; secondary?: SplashChoice } = {
    primary: { label: "Developer mode", view: "ide" },
    secondary: { label: "Simple mode", view: "overview" },
};
const TIPS_SEEN_KEY = "kvrae-tips-seen"; // session: tips already shown
const TIPS_DISMISSED_KEY = "kvrae-tips-dismissed"; // forever: "don't show tips on startup"
const VIEW_SWAP_AT = 650; // the launch fill has covered the screen: the view changes underneath
const WELCOMED_KEY = "kvrae-welcomed"; // forever: the visitor picked Overview or IDE once
const VIEW_KEY = "kvrae-view"; // forever: last chosen view
/** After a Run, how long the Build output stays up before the bottom panel collapses (ms) */
const RUN_COLLAPSE_DELAY = 900;
const OVERVIEW_HASH = "overview";

type LeftTool = "project" | "git" | "resources";
type RightTool = "gradle" | "devices" | "achievements";

/** The hash without "#", decoded (as typed if it isn't valid percent-encoding) */
const hashName = () => {
    const raw = window.location.hash.slice(1);
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
};

/** "#Experience.kt" -> "experience" (deep links to a file) */
const fileIdFromHash = () => {
    const name = hashName().toLowerCase();
    return name ? FILES.find((f) => f.name.toLowerCase() === name)?.id ?? null : null;
};

/** The portfolio app's own screens (not README, a document; not project files, which other apps launch into) */
const isPortfolioScreen = (id: string) => !!FILE_BY_ID[id] && !FILE_BY_ID[id].previewIsDocument && !id.startsWith("project-");
const isOverviewHash = () => window.location.hash.slice(1).toLowerCase() === OVERVIEW_HASH;
/** "#Nope.kt": a link to a file that doesn't exist (shows the not-found screen) */
const missingFromHash = () => {
    const name = hashName().trim();
    return name && !isOverviewHash() && !fileIdFromHash() ? name : null;
};
/** Wait until Monday: one of these, at random */
const MONDAY_JOKES = [
    "Wise. The bugs will still be there on Monday, well rested.",
    "Deploy postponed to Monday. Enjoy your weekend!",
    "Good call. Monday you will thank Friday you.",
];

/** A deep link decides the view; otherwise the last choice, otherwise the simple overview */
const initialView = (): ViewChoice => {
    if (isOverviewHash()) return "overview";
    if (fileIdFromHash()) return "ide";
    return localStorage.getItem(VIEW_KEY) === "ide" ? "ide" : "overview";
};

/** First visit without a deep link: ask how they'd like to browse */
const shouldWelcome = () => !localStorage.getItem(WELCOMED_KEY) && !isOverviewHash() && !fileIdFromHash() && !missingFromHash();

const shouldShowTips = () => !localStorage.getItem(TIPS_DISMISSED_KEY) && !sessionStorage.getItem(TIPS_SEEN_KEY);

const DESKTOP_QUERY = "(min-width: 1024px)";

function useIsDesktop() {
    const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
    useEffect(() => {
        const mq = window.matchMedia(DESKTOP_QUERY);
        const onChange = () => setIsDesktop(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);
    return isDesktop;
}

export default function App() {
    const isDesktop = useIsDesktop();
    // While the tab is in the background its title and favicon ask the visitor to come back
    useTabMissesYou();

    const [booting, setBooting] = useState(() => !sessionStorage.getItem(BOOTED_KEY));
    // True while the splash fully covers the app: its animations pause until the launch reveal starts
    const [covered, setCovered] = useState(booting);
    useEffect(() => {
        if (covered) document.documentElement.dataset.covered = "";
        else delete document.documentElement.dataset.covered;
    }, [covered]);
    // Decided once on load: the hash is rewritten as soon as the app mounts
    const [needsWelcome] = useState(shouldWelcome);
    // A link to a page that doesn't exist (#Nope.kt) shows the not-found screen until the visitor picks a view
    const [missing, setMissing] = useState(missingFromHash);
    const [view, setView] = useState<ViewChoice>(initialView);
    const [welcomeOpen, setWelcomeOpen] = useState(() => !booting && needsWelcome);
    const [tipsOpen, setTipsOpen] = useState(() => !booting && !welcomeOpen && !missing && view === "ide" && shouldShowTips());
    // Phones and tablets: "better on a computer", once per session after the splash (tips and the birthday wait for it)
    const [bigScreen, setBigScreen] = useState(shouldShowBigScreenNotice);
    const [searchOpen, setSearchOpen] = useState(false);
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const openFeedback = useCallback(() => setFeedbackOpen(true), []);

    // A shared link (#About.kt) opens that file; otherwise start on the README
    const [initialId] = useState(fileIdFromHash);
    const [openTabs, setOpenTabs] = useState<string[]>(() =>
        initialId && initialId !== "readme" ? ["readme", initialId] : ["readme", "about"]
    );
    const [activeId, setActiveId] = useState<string | null>(initialId ?? "readme");
    // Read when a debug build finishes (that callback stays stable)
    const activeIdRef = useRef(activeId);
    useEffect(() => {
        activeIdRef.current = activeId;
    }, [activeId]);
    const [mode, setMode] = useState<ViewMode>("split");
    const [selectedLine, setSelectedLine] = useState<number | null>(null);

    // Desktop shows the tree and bottom panel; phones open them on demand
    // Tool windows: one open per side, picked from the stripes (the left one starts on Project on desktop)
    const [leftTool, setLeftTool] = useState<LeftTool | null>(isDesktop ? "project" : null);
    const [rightTool, setRightTool] = useState<RightTool | null>(null);
    const [bottomOpen, setBottomOpen] = useState(isDesktop);
    const [bottomTab, setBottomTab] = useState<BottomTab>("logcat");

    const [build, setBuild] = useState<BuildRequest | null>(null);
    const [launchKey, setLaunchKey] = useState(0);
    const [device, setDevice] = useState<Device>(() => DEVICE_BY_ID[localStorage.getItem("kvrae-device") as Device["id"]] ?? DEFAULT_DEVICE);
    const changeDevice = useCallback((next: Device) => {
        localStorage.setItem("kvrae-device", next.id);
        setDevice(next);
        // Switching the emulator shows the app on it: make sure the preview is visible
        setMode((m) => (m === "code" ? "split" : m));
    }, []);
    const [status, setStatus] = useState<"synced" | "building" | "success">("synced");
    const collapseTimer = useRef(0);
    // Run configuration (toolbar) and the app the emulator is showing; picking an app builds and runs it
    const [app, setApp] = useState<RunApp>(() => APP_BY_ID[localStorage.getItem(APP_KEY) as AppId] ?? DEFAULT_APP);
    // null once stopped: the emulator then shows its idle home screen
    const [runningApp, setRunningApp] = useState<AppId | null>(app.id);
    // Mock debugger: breakpoints per file, and the session (paused line, console)
    const [breakpoints, setBreakpoints] = useState<Record<string, number[]>>({});
    const [debugSession, setDebugSession] = useState<DebugSession | null>(null);
    const breakpointsRef = useRef(breakpoints);
    useEffect(() => {
        breakpointsRef.current = breakpoints;
    }, [breakpoints]);
    const stopApp = useCallback(() => {
        setRunningApp(null);
        setDebugSession(null);
    }, []);
    const toggleBreakpoint = useCallback((fileId: string, line: number) => {
        setBreakpoints((b) => {
            const lines = b[fileId] ?? [];
            return { ...b, [fileId]: lines.includes(line) ? lines.filter((l) => l !== line) : [...lines, line].sort((x, y) => x - y) };
        });
    }, []);

    const openFile = useCallback(
        (id: string) => {
            if (!FILE_BY_ID[id]) return;
            setMissing(null);
            setOpenTabs((tabs) => (tabs.includes(id) ? tabs : [...tabs, id]));
            setActiveId(id);
            setSelectedLine(null);
            if (!isDesktop) setLeftTool(null);
        },
        [isDesktop]
    );

    // While the portfolio app is running, opening one of its own screens (About, Experience, Education, Skills,
    // Reviews, Contact) takes you there on the emulator: the phone is shown if the editor is on code only. While
    // another app runs, files just open (that app stays on the emulator).
    const navigate = useCallback(
        (id: string) => {
            openFile(id);
            if (runningApp === DEFAULT_APP.id && isPortfolioScreen(id)) setMode((m) => (m === "code" ? "split" : m));
        },
        [openFile, runningApp]
    );

    const closeFile = (id: string) => {
        const next = openTabs.filter((t) => t !== id);
        if (id === activeId) {
            const index = openTabs.indexOf(id);
            setActiveId(next[Math.min(index, next.length - 1)] ?? null);
        }
        setOpenTabs(next);
    };

    // Switching views plays the splash's launch for the mode being opened: its shape grows from where the visitor
    // clicked and fills the screen (gold with a build for the IDE, paper with a résumé card for the profile), the view
    // changes underneath, then a circle opens onto it. Not while the splash covers the page, nor with reduced motion.
    // Picture-in-picture: the running app follows the visitor to the Profile, unless they close it (until the next
    // switch to the Profile or the next launch)
    const [pipHidden, setPipHidden] = useState(false);
    const mainRef = useRef<HTMLElement>(null);
    const pipArea = useCallback(() => mainRef.current?.getBoundingClientRect() ?? null, []);
    const viewRef = useRef(view);
    const bootingRef = useRef(booting);
    useEffect(() => {
        viewRef.current = view;
        bootingRef.current = booting;
    }, [view, booting]);
    const lastPointer = useRef<{ x: number; y: number } | null>(null);
    useEffect(() => {
        const onDown = (e: PointerEvent) => (lastPointer.current = { x: e.clientX, y: e.clientY });
        window.addEventListener("pointerdown", onDown, true);
        return () => window.removeEventListener("pointerdown", onDown, true);
    }, []);
    const [viewSwap, setViewSwap] = useState<{ view: ViewChoice; x: number; y: number; reveal: boolean } | null>(null);
    // Then a hole in the mode's shape opens from the centre onto the new view
    const swapRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!viewSwap?.reveal || !swapRef.current) return;
        revealHole(swapRef.current, viewSwap.view === "ide" ? "cookie9" : "flower", innerWidth / 2, innerHeight / 2, EXIT_MS);
    }, [viewSwap?.reveal, viewSwap?.view]);
    const swapTimers = useRef<number[]>([]);
    useEffect(() => () => swapTimers.current.forEach(clearTimeout), []);
    const changeView = useCallback((next: ViewChoice) => {
        localStorage.setItem(VIEW_KEY, next);
        setSearchOpen(false);
        if (next === "overview") setPipHidden(false);
        if (next !== viewRef.current && !bootingRef.current) unlock("two-sides");
        const animate =
            next !== viewRef.current && !bootingRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        viewRef.current = next;
        swapTimers.current.forEach(clearTimeout);
        if (!animate) {
            setViewSwap(null);
            return setView(next);
        }
        const { x, y } = lastPointer.current ?? { x: innerWidth / 2, y: innerHeight / 2 };
        setViewSwap({ view: next, x, y, reveal: false });
        swapTimers.current = [
            // The fill covers the screen after ~620ms: change the view underneath it
            window.setTimeout(() => setView(next), VIEW_SWAP_AT),
            window.setTimeout(() => setViewSwap((v) => v && { ...v, reveal: true }), REVEAL_AT),
            window.setTimeout(() => setViewSwap(null), REVEAL_AT + EXIT_MS),
        ];
    }, []);

    // The splash ends with both mode cards (that choice replaces the welcome dialog). A link to the profile
    // (#overview) puts Simple mode first, so Enter picks it; the other card is always offered too.
    const [splashChoices, setSplashChoices] = useState<{ primary: SplashChoice; secondary?: SplashChoice }>(() =>
        isOverviewHash() ? { primary: FULL_CHOICES.secondary!, secondary: FULL_CHOICES.primary } : FULL_CHOICES
    );

    // Replay intro: the page closes into a circle on the clicked control, then the splash plays again
    const [closing, setClosing] = useState<{ x: number; y: number; r: number } | null>(null);
    const [introKey, setIntroKey] = useState(0);
    const replayIntro = useCallback(
        (origin?: { x: number; y: number }) => {
            if (booting || closing) return;
            const w = window.innerWidth;
            const h = window.innerHeight;
            const x = origin?.x ?? w / 2;
            const y = origin?.y ?? h / 2;
            setSearchOpen(false);
            setTipsOpen(false);
            setFeedbackOpen(false);
            setWelcomeOpen(false);
            unlock("rewind");
            setClosing({ x, y, r: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) });
        },
        [booting, closing]
    );
    // After the page has closed, the clock rewinds to the visitor's arrival, then the splash plays again
    const [rewinding, setRewinding] = useState(false);
    const afterClose = () => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return startReplay();
        setRewinding(true);
    };
    // The page closes into a turning cookie shape on the clicked control (the launch reveal, backwards)
    const closeRef = useRef<HTMLDivElement>(null);
    const afterCloseRef = useRef(afterClose);
    useEffect(() => {
        afterCloseRef.current = afterClose;
    });
    useLayoutEffect(() => {
        const el = closeRef.current;
        if (!closing || !el) return;
        const w = innerWidth;
        const h = innerHeight;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const anim = el.animate(
            shapeKeyframes({ shape: "cookie9", x: closing.x, y: closing.y, from: coverRadius("cookie9", closing.x, closing.y, w, h), to: 0, turn: -120, hole: { w, h } }),
            { duration: reduced ? 1 : 750, easing: "cubic-bezier(0.6, 0, 0.4, 1)", fill: "forwards" }
        );
        let done = false;
        anim.finished.then(() => {
            if (!done) afterCloseRef.current();
        }, () => {});
        return () => {
            done = true;
        };
    }, [closing]);

    const startReplay = useCallback(() => {
        setRewinding(false);
        setCovered(true);
        setSplashChoices(FULL_CHOICES);
        setIntroKey((k) => k + 1);
        setBooting(true);
        setClosing(null);
    }, []);

    const launchFromSplash = useCallback(
        (next: ViewChoice) => {
            setCovered(false);
            changeView(next);
        },
        [changeView]
    );

    const finishBoot = useCallback(
        (next: ViewChoice) => {
            sessionStorage.setItem(BOOTED_KEY, "1");
            localStorage.setItem(WELCOMED_KEY, "1");
            setBooting(false);
            changeView(next);
            if (next === "ide" && shouldShowTips()) setTipsOpen(true);
        },
        [changeView]
    );

    const chooseView = (next: ViewChoice) => {
        localStorage.setItem(WELCOMED_KEY, "1");
        setWelcomeOpen(false);
        changeView(next);
        if (next === "ide" && shouldShowTips()) setTipsOpen(true);
    };

    const openInIde = (id: string) => {
        changeView("ide");
        navigate(id);
    };

    const contact = () => {
        if (view === "overview") document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
        else {
            // Show the contact screen itself: the portfolio on the emulator (not another app that's running), the
            // phone visible (not code only) and, on a phone, nothing covering it
            openFile("manifest");
            setRunningApp(DEFAULT_APP.id);
            setMode((m) => (m === "code" ? "split" : m));
            if (!isDesktop) {
                setLeftTool(null);
                setRightTool(null);
                window.clearTimeout(collapseTimer.current);
                setBottomOpen(false);
            }
        }
    };

    // The tour's phone tip: open a file that has a phone screen (README is a document) with the phone visible
    const showPhone = useCallback(() => {
        if (!activeId || FILE_BY_ID[activeId]?.previewIsDocument) openFile("about");
        setMode((m) => (m === "code" ? "split" : m));
        if (!isDesktop) {
            setLeftTool(null);
            setRightTool(null);
            setBottomOpen(false);
        }
    }, [activeId, openFile, isDesktop]);

    const closeTips = (dontShowAgain: boolean) => {
        sessionStorage.setItem(TIPS_SEEN_KEY, "1");
        if (dontShowAgain) localStorage.setItem(TIPS_DISMISSED_KEY, "1");
        setTipsOpen(false);
    };

    // The address bar follows the view and open file, so either can be shared as a link (the broken link stays
    // while the not-found screen shows)
    useEffect(() => {
        if (missing) return;
        const name = view === "overview" ? OVERVIEW_HASH : activeId ? FILE_BY_ID[activeId]?.name : null;
        const url = name ? `#${encodeURIComponent(name)}` : window.location.pathname + window.location.search;
        window.history.replaceState(null, "", url);
        trackView(name ? `#${name}` : "");
    }, [activeId, view, missing]);

    useEffect(() => {
        const onHashChange = () => {
            if (isOverviewHash()) {
                setMissing(null);
                return changeView("overview");
            }
            const id = fileIdFromHash();
            if (id) {
                setMissing(null);
                changeView("ide");
                navigate(id);
            } else {
                setMissing(missingFromHash());
            }
        };
        window.addEventListener("hashchange", onHashChange);
        return () => window.removeEventListener("hashchange", onHashChange);
    }, [navigate, changeView]);

    // Search Everywhere: Shift pressed twice on its own, or Ctrl/Cmd+K (IDE view only)
    useEffect(() => {
        if (view !== "ide") return;
        let lastShift = 0;
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setSearchOpen(true);
            } else if (e.key !== "Shift") {
                lastShift = 0; // Shift used as a modifier (e.g. typing capitals) doesn't count
            }
        };
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.key !== "Shift") return;
            const now = Date.now();
            if (now - lastShift < 400) {
                setSearchOpen(true);
                lastShift = 0;
            } else {
                lastShift = now;
            }
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [view]);

    // Easter eggs: God mode (Konami code) builds instantly; a short note above the status bar; the Friday deploy check
    const [godMode, setGodMode] = useState(false);
    // June 8 (or ?birthday): Karam's birthday screen, once per session, after the splash
    const [birthday, setBirthday] = useState(shouldShowBirthday);
    const closeBirthday = useCallback(() => {
        markBirthdaySeen();
        setBirthday(false);
    }, []);
    const [chasing, setChasing] = useState(false);
    const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
    const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
    // toast() from utils/toast.ts, for components that don't have showToast
    useEffect(() => {
        const onToast = (e: Event) => showToast((e as CustomEvent<string>).detail);
        window.addEventListener(TOAST_EVENT, onToast);
        return () => window.removeEventListener(TOAST_EVENT, onToast);
    }, [showToast]);
    // Late at night (00:00 to 04:59, or ?latenight), the IDE asks once per session
    useEffect(() => {
        if (view !== "ide" || booting || welcomeOpen || missing || !shouldGreetLateNight()) return;
        const id = window.setTimeout(() => {
            markLateNightGreeted();
            unlock("night-owl");
            showToast(`It's ${clockTime()}. Ship it or sleep?`);
        }, 1600);
        return () => window.clearTimeout(id);
    }, [view, booting, welcomeOpen, missing, showToast]);
    const [fridayRun, setFridayRun] = useState<{ target: RunApp; debug: boolean } | null>(null);
    useKonami(() => {
        const on = !godMode;
        setGodMode(on);
        unlock("god-mode");
        showToast(on ? "God mode on: builds take 0 ms, bugs fear you" : "God mode off: builds are back to mortal speed");
        if (on && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setChasing(true);
    });

    const startBuild = useCallback(
        (run: boolean, target: RunApp = app, debug = false, noFriday = false) => {
            if (status === "building") return;
            // Running (not Make Project) on a Friday asks first, once per session; not for runs from the Profile's
            // "Try it live", whose visitors are recruiters who didn't ask for a developer joke
            if (run && !noFriday && shouldAskFriday()) return setFridayRun({ target, debug });
            window.clearTimeout(collapseTimer.current);
            setStatus("building");
            setBottomTab("build");
            setBottomOpen(true);
            if (debug) setDebugSession(null);
            setBuild({ id: Date.now(), run, device: deviceLabel(device), app: target, debug, fast: godMode });
        },
        [status, device, app, godMode]
    );
    const startDebug = useCallback(() => startBuild(true, app, true), [startBuild, app]);

    // Debugger steps: resume runs to the next breakpoint in the file (or on), step over moves to the next statement
    const resumeDebug = useCallback(() => {
        setDebugSession((s) => {
            if (!s || s.line === null) return s;
            const next = (breakpoints[s.fileId] ?? []).find((l) => l > s.line!);
            const name = FILE_BY_ID[s.fileId]?.name;
            return next
                ? { ...s, line: next, console: [...s.console, `Breakpoint reached at ${name}:${next}`] }
                : { ...s, line: null, console: [...s.console, "Resumed: the app is running"] };
        });
    }, [breakpoints]);
    const stepOver = useCallback(() => {
        setDebugSession((s) => {
            if (!s || s.line === null) return s;
            const next = codeLines(s.fileId).find((l) => l > s.line!);
            const name = FILE_BY_ID[s.fileId]?.name;
            return next
                ? { ...s, line: next, console: [...s.console, `Step over: ${name}:${next}`] }
                : { ...s, line: null, console: [...s.console, "End of the method: the app is running"] };
        });
    }, []);
    const stopDebug = useCallback(() => {
        setDebugSession((s) => (s ? null : s));
    }, []);

    const changeApp = useCallback(
        (next: RunApp, noFriday = false) => {
            localStorage.setItem(APP_KEY, next.id);
            setApp(next);
            startBuild(true, next, false, noFriday);
        },
        [startBuild]
    );

    // The build log remounts whenever the bottom panel reopens: a build is handled once, or reopening the panel
    // after a Run would relaunch the app and collapse the panel again
    const [finishedBuild, setFinishedBuild] = useState(0);
    const finishedRef = useRef(0);
    const onBuildFinished = useCallback(
        (request: BuildRequest) => {
            if (finishedRef.current === request.id) return;
            finishedRef.current = request.id;
            setFinishedBuild(request.id);
            setStatus("success");
            if (request.run) setPipHidden(false);
            // "Launching" the app opens the profile in its preview
            if (request.run && request.debug) {
                // Debug: launch, then pause on the first breakpoint of the file being looked at (the app's launch file
                // otherwise), setting one on its first declaration if it has none
                const launched = request.app ?? DEFAULT_APP;
                setRunningApp(launched.id);
                setLaunchKey(request.id);
                const current = activeIdRef.current;
                const fileId = current && !FILE_BY_ID[current]?.previewIsDocument ? current : launched.launchFile;
                const existing = breakpointsRef.current[fileId] ?? [];
                const line = existing[0] ?? defaultBreakpoint(fileId);
                if (!existing.length && line) setBreakpoints((b) => ({ ...b, [fileId]: [line] }));
                openFile(fileId);
                // The paused line must be visible: code beside the phone on desktop, code alone on a phone
                setMode((m) => (window.innerWidth >= 1024 ? (m === "design" ? "split" : m) : "code"));
                setDebugSession({
                    app: launched,
                    fileId,
                    line,
                    console: [
                        "Connected to the target VM, address: 'localhost:5005', transport: 'socket'",
                        line ? `Breakpoint reached at ${FILE_BY_ID[fileId]?.name}:${line}` : "Running",
                    ],
                });
                setBottomTab("debug");
                setBottomOpen(true);
                unlock("it-runs");
                if (line) unlock("breakpoint");
            } else if (request.run) {
                const launched = request.app ?? DEFAULT_APP;
                setRunningApp(launched.id);
                unlock("it-runs");
                openFile(launched.launchFile);
                setMode((m) => (m === "code" ? "split" : m));
                setLaunchKey(request.id);
                // Then the panel gets out of the way, so the emulator takes the editor's full height
                window.clearTimeout(collapseTimer.current);
                collapseTimer.current = window.setTimeout(() => setBottomOpen(false), request.fast ? 0 : RUN_COLLAPSE_DELAY);
            }
        },
        [openFile]
    );

    // Run: Shift+F10, Make Project: Ctrl/Cmd+F9 (IDE view only)
    useEffect(() => {
        if (view !== "ide") return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "F10" && e.shiftKey) {
                e.preventDefault();
                startBuild(true);
            } else if (e.key === "F9" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                startBuild(false);
            } else if (e.key === "F9" && e.shiftKey) {
                e.preventDefault();
                startDebug();
            } else if (e.key === "F8" && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                stepOver();
            } else if (e.key === "F9" && !e.shiftKey) {
                e.preventDefault();
                resumeDebug();
            } else if (e.key === "F2" && (e.ctrlKey || e.metaKey)) {
                // Stop, as in the IDE
                e.preventDefault();
                stopApp();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [startBuild, startDebug, stepOver, resumeDebug, stopApp, view]);

    const activeFile = activeId ? FILE_BY_ID[activeId] : null;

    // The screensaver waits for a quiet IDE: nothing covering it, no dialog, no build
    const screensaverOn =
        view === "ide" && !booting && !covered && !closing && !rewinding && !viewSwap && !searchOpen && !tipsOpen && !welcomeOpen &&
        !feedbackOpen && !missing && !fridayRun && !birthday && !bigScreen && !chasing && status !== "building";
    // What the picture-in-picture window shows: the portfolio on the screen it was on, another app on its launch file
    const pipFile =
        runningApp === DEFAULT_APP.id ? FILE_BY_ID[activeId && isPortfolioScreen(activeId) ? activeId : "about"] : runningApp ? FILE_BY_ID[APP_BY_ID[runningApp].launchFile] : null;

    const toggleLeft = (tool: LeftTool) => {
        const opening = leftTool !== tool;
        setLeftTool(opening ? tool : null);
        if (opening && window.innerWidth < 1280) setRightTool(null);
    };
    const toggleRight = (tool: RightTool) => {
        const opening = rightTool !== tool;
        setRightTool(opening ? tool : null);
        // Below 1280px there isn't room for the editor between two tool windows
        if (opening && window.innerWidth < 1280) setLeftTool(null);
    };
    const toggleBottom = (tab: BottomTab) => {
        window.clearTimeout(collapseTimer.current);
        if (bottomOpen && bottomTab === tab) return setBottomOpen(false);
        setBottomTab(tab);
        setBottomOpen(true);
    };
    const hideLeft = () => setLeftTool(null);
    // The Profile's "easter eggs found" chip: the IDE with the trophy panel open
    const openAchievements = () => {
        changeView("ide");
        setRightTool("achievements");
        if (window.innerWidth < 1280) setLeftTool(null);
    };
    const hideRight = () => setRightTool(null);

    const leftItems: StripeItem[] = [
        { id: "project", label: "Project", icon: FiFolder, active: leftTool === "project", onClick: () => toggleLeft("project"), tour: "tree-toggle" },
        { id: "git", label: "Git", icon: VscGitCommit, active: leftTool === "git", onClick: () => toggleLeft("git") },
        { id: "resources", label: "Resource Manager", icon: FiImage, active: leftTool === "resources", onClick: () => toggleLeft("resources") },
    ];
    const bottomItems: StripeItem[] = [
        { id: "logcat", label: "Logcat", icon: FiList, active: bottomOpen && bottomTab === "logcat", onClick: () => toggleBottom("logcat") },
        { id: "profiler", label: "Profiler", icon: FiActivity, active: bottomOpen && bottomTab === "profiler", onClick: () => toggleBottom("profiler") },
        { id: "terminal", label: "Terminal", icon: FiTerminal, active: bottomOpen && bottomTab === "terminal", onClick: () => toggleBottom("terminal") },
        { id: "build", label: "Build", icon: FiTool, active: bottomOpen && bottomTab === "build", onClick: () => toggleBottom("build") },
        { id: "debug", label: "Debug", icon: VscDebugAlt, active: bottomOpen && bottomTab === "debug", onClick: () => toggleBottom("debug") },
    ];
    const rightItems: StripeItem[] = [
        { id: "gradle", label: "Gradle", icon: VscSymbolStructure, active: rightTool === "gradle", onClick: () => toggleRight("gradle") },
        { id: "devices", label: "Device Manager", icon: MdDevices, active: rightTool === "devices", onClick: () => toggleRight("devices") },
        { id: "achievements", label: "Achievements", icon: MdEmojiEvents, active: rightTool === "achievements", onClick: () => toggleRight("achievements"), tour: "achievements" },
        {
            id: "running",
            label: mode === "code" ? "Running Devices: show the emulator" : "Running Devices: hide the emulator",
            icon: FiSmartphone,
            active: mode !== "code",
            onClick: () => setMode((m) => (m === "code" ? "split" : "code")),
        },
    ];
    // Moved here from the top bar
    const actionItems: StripeItem[] = [
        { id: "feedback", label: "Share your feedback", icon: FiMessageSquare, onClick: openFeedback, tour: "feedback" },
        { id: "tips", label: "Tip of the Day", icon: FiHelpCircle, onClick: () => setTipsOpen(true) },
        {
            id: "replay",
            label: "Replay the loading screen",
            icon: FiRotateCcw,
            onClick: (e) => {
                const r = e.currentTarget.getBoundingClientRect();
                replayIntro({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
            },
        },
    ];

    const leftPanel =
        leftTool === "git" ? (
            <GitPanel onHide={hideLeft} />
        ) : leftTool === "resources" ? (
            <ResourcePanel onHide={hideLeft} onOpen={navigate} />
        ) : (
            <ProjectTree activeId={activeId ?? ""} onOpen={navigate} onHide={hideLeft} />
        );
    // Phones: the drawer holds every tool window and action (the toolbar has no room and there is no right stripe);
    // anything that isn't a tool window closes it first, so its result is visible
    const closeDrawer = () => {
        setLeftTool(null);
        setRightTool(null);
    };
    const thenClose = (item: StripeItem): StripeItem => ({
        ...item,
        onClick: (e) => {
            item.onClick(e);
            closeDrawer();
        },
    });
    const download = () => {
        const a = document.createElement("a");
        a.href = resumeUrl;
        a.download = resumeFileName;
        a.click();
        unlock("for-the-files");
    };
    const drawerTop = [...leftItems, ...rightItems.filter((i) => i.id !== "running")];
    const drawerBottom = [
        ...bottomItems,
        ...actionItems,
        { id: "resume", label: "Download my résumé (PDF)", icon: FiDownload, onClick: download },
        { id: "linkedin", label: "LinkedIn", icon: FaLinkedin, onClick: () => window.open(about.socials.linkedin, "_blank", "noopener,noreferrer") },
        { id: "github", label: "GitHub", icon: FaGithub, onClick: () => window.open(about.socials.github, "_blank", "noopener,noreferrer") },
    ].map(thenClose);
    const drawerOpen = !isDesktop && (leftTool !== null || rightTool !== null);

    const rightPanel =
        rightTool === "gradle" ? (
            <GradlePanel
                onHide={hideRight}
                building={status === "building"}
                onBuild={(a) => {
                    startBuild(false, a);
                    if (!isDesktop) closeDrawer();
                }}
                onRun={(a) => {
                    changeApp(a);
                    if (!isDesktop) closeDrawer();
                }}
            />
        ) : rightTool === "achievements" ? (
            <AchievementsPanel onHide={hideRight} />
        ) : (
            <DeviceManagerPanel onHide={hideRight} device={device} onChange={changeDevice} />
        );

    return (
        <div
            className={`flex h-[100dvh] flex-col overflow-hidden bg-ide-bg font-sans text-ide-text ${view === "ide" ? "pizza-cursor" : "cat-cursor"}`}
            data-view={view}
            data-baking={view === "ide" && status === "building" ? "" : undefined}
        >
            <CursorCrumbs />
            {view === "ide" ? <PizzaCursor /> : <CatCursor />}
            <Toolbar
                building={status === "building"}
                onRun={() => startBuild(true)}
                onBuild={() => startBuild(false)}
                onToggleTree={() => (leftTool || rightTool ? closeDrawer() : setLeftTool("project"))}
                onSearch={() => setSearchOpen(true)}
                onGit={() => setLeftTool((t) => (t === "git" ? null : "git"))}
                view={view}
                onViewChange={changeView}
                onContact={contact}
                device={device}
                onDeviceChange={changeDevice}
                app={app}
                onAppChange={changeApp}
                runningName={runningApp ? APP_BY_ID[runningApp].name : null}
                onStop={stopApp}
                onDebug={startDebug}
                rerun={runningApp === app.id}
            />

            {view === "overview" ? (
                <main ref={mainRef} className="min-h-0 flex-1">
                    <Overview onOpenInIde={openInIde} onTryApp={(id) => { changeView("ide"); changeApp(APP_BY_ID[id], true); }} onFeedback={openFeedback} onAchievements={openAchievements} />
                </main>
            ) : (
            <>
            <div className="relative flex min-h-0 flex-1">
                {isDesktop && <ToolStripe side="left" top={leftItems} bottom={bottomItems} />}
                {/* Tool window: side panel on desktop */}
                {isDesktop && leftTool && <aside className="w-80 shrink-0 border-r border-ide-border">{leftPanel}</aside>}
                {/* Phones: an overlay drawer with one stripe of every tool, and the open tool window beside it */}
                {drawerOpen && (
                    <>
                        <div className="absolute inset-0 z-20 bg-black/50" onClick={closeDrawer} />
                        <aside data-tour-drawer className="absolute inset-y-0 left-0 z-30 flex w-[22rem] max-w-[90vw] border-r border-ide-border shadow-2xl">
                            <ToolStripe side="left" top={drawerTop} bottom={drawerBottom} className="overflow-y-auto" />
                            <div className="h-full min-w-0 flex-1 bg-ide-panel">{leftTool ? leftPanel : rightPanel}</div>
                        </aside>
                    </>
                )}

                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="relative min-h-0 flex-1">
                        <Editor
                            openTabs={openTabs}
                            activeId={activeId}
                            mode={mode}
                            isDesktop={isDesktop}
                            selectedLine={selectedLine}
                            onSelect={navigate}
                            onClose={closeFile}
                            onModeChange={setMode}
                            onLineSelect={setSelectedLine}
                            onOpen={navigate}
                            onRun={() => startBuild(true)}
                            onFeedback={openFeedback}
                            launchKey={launchKey}
                            device={device}
                            runningApp={runningApp}
                            onRunApp={(id) => changeApp(APP_BY_ID[id])}
                            breakpoints={breakpoints}
                            onToggleBreakpoint={toggleBreakpoint}
                            paused={debugSession?.line ? { fileId: debugSession.fileId, line: debugSession.line } : null}
                        />
                        <DebugDuck session={debugSession} />
                    </div>
                    {bottomOpen && (
                        <div className={`shrink-0 transition-[height] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${isDesktop ? (bottomTab === "profiler" ? "h-72" : "h-48") : bottomTab === "profiler" ? "h-[55%]" : "h-[45%]"}`}>
                            <BottomPanel
                                tab={bottomTab}
                                onTabChange={setBottomTab}
                                onCollapse={() => setBottomOpen(false)}
                                build={build}
                                buildDone={build?.id === finishedBuild}
                                onBuildFinished={onBuildFinished}
                                onOpen={navigate}
                                onRun={(id) => (id ? changeApp(APP_BY_ID[id]) : startBuild(true))}
                                onBuild={() => startBuild(false)}
                                onSearch={() => setSearchOpen(true)}
                                onFeedback={openFeedback}
                                onReplayIntro={replayIntro}
                                device={device}
                                onDeviceChange={changeDevice}
                                debug={debugSession}
                                onDebug={startDebug}
                                onResume={resumeDebug}
                                onStepOver={stepOver}
                                onStopDebug={stopDebug}
                            />
                        </div>
                    )}
                </div>
                {isDesktop && rightTool && <aside className="w-72 shrink-0 border-l border-ide-border">{rightPanel}</aside>}
                {isDesktop && <ToolStripe side="right" top={rightItems} bottom={actionItems} />}
            </div>

            <StatusBar
                file={activeFile}
                selectedLine={selectedLine}
                status={status}
                build={build}
                bottomOpen={bottomOpen}
                onToggleBottom={() => {
                    window.clearTimeout(collapseTimer.current);
                    setBottomOpen((o) => !o);
                }}
            />
            </>
            )}

            {searchOpen && <SearchEverywhere onOpen={navigate} onClose={() => setSearchOpen(false)} />}
            {tipsOpen && !(bigScreen && !booting && !welcomeOpen && !missing) && (
                <TipsDialog
                    onClose={closeTips}
                    onReveal={(what) => {
                        if (what === "phone") return showPhone();
                        // Phones keep Feedback (and the other tools) in the drawer: open it for the tip, close it after
                        setRightTool(null);
                        setLeftTool("project");
                        return () => setLeftTool(null);
                    }}
                />
            )}
            {welcomeOpen && <WelcomeDialog onChoose={chooseView} />}
            {missing && (
                <NotFoundScreen
                    name={missing}
                    onProfile={() => {
                        setMissing(null);
                        changeView("overview");
                    }}
                    onIde={() => {
                        setMissing(null);
                        changeView("ide");
                        if (shouldShowTips()) setTipsOpen(true);
                    }}
                />
            )}
            {fridayRun && (
                <FridayDialog
                    onShip={() => {
                        confirmFriday();
                        unlock("friday");
                        setFridayRun(null);
                        startBuild(true, fridayRun.target, fridayRun.debug);
                    }}
                    onWait={() => {
                        setFridayRun(null);
                        showToast(MONDAY_JOKES[Math.floor(Math.random() * MONDAY_JOKES.length)]);
                    }}
                />
            )}
            {view === "overview" && runningApp && launchKey > 0 && !pipHidden && !viewSwap && !booting && pipFile && (
                <PipWindow
                    app={runningApp}
                    device={device}
                    launchKey={launchKey}
                    file={pipFile}
                    ctx={{ onOpen: openInIde, onRun: () => changeView("ide"), onFeedback: openFeedback }}
                    onRunApp={(id) => {
                        changeView("ide");
                        changeApp(APP_BY_ID[id], true);
                    }}
                    onShowCode={(id) => {
                        openInIde(id);
                        setMode("split");
                    }}
                    onBackToIde={() => changeView("ide")}
                    onClose={() => setPipHidden(true)}
                    area={pipArea}
                />
            )}
            <Screensaver enabled={screensaverOn} />
            {/* Ctrl/Cmd+P: only this clean résumé prints (egg2-print in index.css) */}
            <PrintResume />
            <AchievementToast onContact={contact} />
            {toast && <EggToast key={toast.id} message={toast.text} onDone={() => setToast(null)} />}
            {chasing && <CatChase onDone={() => setChasing(false)} />}
            {bigScreen && !booting && !missing && !welcomeOpen && (
                <BigScreenNotice
                    theme={view === "overview" && localStorage.getItem("kvrae-overview-theme") === "light" ? "light" : "dark"}
                    onClose={() => setBigScreen(false)}
                />
            )}
            {birthday && !bigScreen && !booting && !missing && !welcomeOpen && (
                <BirthdayScreen
                    onClose={closeBirthday}
                    onWish={() => {
                        closeBirthday();
                        openFeedback();
                    }}
                />
            )}
            {feedbackOpen && (
                <FeedbackDialog
                    // Match the page underneath: the Overview's chosen theme, dark in the IDE
                    theme={view === "overview" && localStorage.getItem("kvrae-overview-theme") === "light" ? "light" : "dark"}
                    onClose={() => setFeedbackOpen(false)}
                />
            )}
            {/* Profile ↔ IDE: the mode's launch fill, then the circle opens onto the new view */}
            {viewSwap && (
                <div ref={swapRef} className={`fixed inset-0 z-[90] ${viewSwap.reveal ? "pointer-events-none" : ""}`} aria-hidden>
                    <LaunchFill view={viewSwap.view} x={viewSwap.x} y={viewSwap.y} />
                </div>
            )}
            {/* Splash overlays the already-mounted IDE so its exit animation reveals it */}
            {booting && <SplashScreen key={introKey} {...splashChoices} onLaunch={launchFromSplash} onDone={finishBoot} />}
            {closing && (
                <div
                    ref={closeRef}
                    className="intro-close fixed inset-0 z-[61]"
                    style={{ backgroundColor: SPLASH_BG }}
                    aria-hidden
                />
            )}
            {rewinding && <RewindClock onDone={startReplay} />}
        </div>
    );
}
