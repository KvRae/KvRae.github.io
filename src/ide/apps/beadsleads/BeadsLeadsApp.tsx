import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { asset } from "../../../utils/content.ts";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import type { Device } from "../../devices.ts";
import { img } from "./assets.ts";
import GameScreen from "./GameScreen.tsx";
import { Closed, LoginScene, MenuScene, Splash } from "./menus.tsx";
import { type Bl, BlContext, type BlState, freshState, type Scene } from "./state.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: BlState = freshState();
let lastLaunch = 0;

type Sound = "click" | "drag" | "fail" | "game-over";
const audio: Partial<Record<Sound, HTMLAudioElement>> = {};

/** How long the wipe disc takes to cover the screen (half of .bl-wipe) */
const WIPE_COVER = 300;

/**
 * BeadsLeads (com.KVRLab.BeadsLeads), the Unity game, rebuilt for the emulator: the KVR Lab splash, the Login
 * scene (PlayFab sign-in, register, reset, or play as a guest), the Menu scene with its panels (game modes,
 * settings, account stats, feedback, how to play) and the two game scenes, against the CPU or a second player,
 * with drag and drop, pause and game over. The art, sounds and font are the game's own. Nothing is sent.
 */
export default function BeadsLeadsApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<BlState>(saved);
    const soundOn = useRef(state.sound);
    soundOn.current = state.sound;

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run cold-starts the game at the splash, signed out (the stats stay on the device)
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setState(freshState());
    }, [launchKey]);

    const set = useCallback((patch: Partial<BlState>) => setState((s) => ({ ...s, ...patch })), []);
    const update = useCallback((fn: (s: BlState) => BlState) => setState(fn), []);

    const timers = useRef<number[]>([]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    const go = useCallback((scene: Scene, patch: Partial<BlState> = {}) => {
        setState((s) => ({ ...s, wipe: Date.now() }));
        timers.current.push(window.setTimeout(() => setState((s) => ({ ...s, ...patch, scene })), WIPE_COVER));
    }, []);

    const play = useCallback((sound: Sound) => {
        if (!soundOn.current) return;
        const el = (audio[sound] ??= new Audio(asset(`audio/beadsleads/${sound}.mp3`)));
        el.volume = 0.6;
        el.currentTime = 0;
        el.play().catch(() => {});
    }, []);
    const click = useCallback(() => play("click"), [play]);

    // The splash plays its intro (about 3 s, a tap skips it), then the Login scene
    useEffect(() => {
        if (state.scene !== "splash") return;
        const timer = setTimeout(() => go("login", { loginPanel: "welcome" }), 3200);
        return () => clearTimeout(timer);
    }, [state.scene, go]);

    // The wipe disc is removed once it has shrunk away
    const [wiping, setWiping] = useState(0);
    useEffect(() => {
        if (!state.wipe) return;
        setWiping(state.wipe);
        const timer = setTimeout(() => setWiping(0), 700);
        return () => clearTimeout(timer);
    }, [state.wipe]);

    const bl = useMemo<Bl>(() => ({ state, set, update, go, click, play, wide: device.rail }), [state, set, update, go, click, play, device.rail]);

    const scene = (() => {
        switch (state.scene) {
            case "splash":
                return <Splash />;
            case "login":
                return <LoginScene />;
            case "menu":
                return <MenuScene />;
            case "game":
                return <GameScreen />;
            case "closed":
                return <Closed />;
        }
    })();

    return (
        <BlContext.Provider value={bl}>
            <PhoneMockup device={device} themeClass={`bl-game ${state.beadColor === 1 ? "bl-lemon" : ""}`} fontClass="font-candy" onPointerDown={startDragScroll} immersive>
                <div className="relative h-full overflow-hidden bg-surface">
                    {/* Scenes keep their controls clear of the bars; their backgrounds bleed under them (bl-bleed) */}
                    <div className="h-full pt-[var(--phone-inset-top)] pb-[var(--phone-inset-bottom)]">
                        <div className="relative h-full">{scene}</div>
                    </div>
                    {wiping > 0 && (
                        <img
                            key={wiping}
                            src={img("wipe.webp")}
                            alt=""
                            aria-hidden
                            draggable={false}
                            className="bl-wipe pointer-events-none absolute left-1/2 top-1/2 z-50 aspect-square w-[310%] max-w-none"
                        />
                    )}
                </div>
            </PhoneMockup>
        </BlContext.Provider>
    );
}
