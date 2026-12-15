import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PhoneMockup from "../../../components/PhoneMockup.tsx";
import { asset } from "../../../utils/content.ts";
import { startDragScroll } from "../../../utils/dragScroll.ts";
import type { Device } from "../../devices.ts";
import GameScreen from "./GameScreen.tsx";
import { MenuScene, Splash } from "./menus.tsx";
import { WipeDisc } from "./scenery.tsx";
import { BACKGROUNDS, BEADS, type Bl, BlContext, type BlState, freshState, type Scene, type Sound, unfinished } from "./state.ts";

// Kept outside React so the app survives the preview remounting (Code ↔ Split ↔ Design), like a running app
let saved: BlState = freshState();
let lastLaunch = 0;

const audio: Partial<Record<Sound, HTMLAudioElement>> = {};

/** How long the wipe disc takes to cover the screen (half of .bl-wipe) */
const WIPE_COVER = 300;

/**
 * BeadsLeads 2 (com.kvrae.beadsleads), my Kotlin and Compose game, rebuilt for the emulator: the KVR Lab splash, the
 * menu with its panels (game modes, CPU level, settings, stats, how to play) and the game, against the CPU or a second
 * player, with drag and drop, the turn counter, hints, undo, pause and the result. Colours, art and sounds are the app's.
 */
export default function BeadsLeadsApp({ device, launchKey }: { device: Device; launchKey: number }) {
    const [state, setState] = useState<BlState>(saved);
    const soundOn = useRef(state.settings.sound);
    soundOn.current = state.settings.sound;

    useEffect(() => {
        saved = state;
    }, [state]);

    // Each Run cold-starts the game at the splash; a game left before its end can still be continued
    useEffect(() => {
        if (!launchKey || launchKey === lastLaunch) return;
        lastLaunch = launchKey;
        setState((s) => ({ ...freshState(), ...(unfinished(s.match) ? { match: { ...s.match, paused: false }, series: s.series, level: s.level } : {}) }));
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
        const el = (audio[sound] ??= new Audio(asset(`audio/beadsleads/${sound}.wav`)));
        el.volume = 0.6;
        el.currentTime = 0;
        el.play().catch(() => {});
    }, []);
    const click = useCallback(() => play("click"), [play]);

    // The splash plays its intro (about 3 s, a tap skips it), then the menu
    useEffect(() => {
        if (state.scene !== "splash") return;
        const timer = setTimeout(() => go("menu", { menuPanel: "main" }), 3200);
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

    const bl = useMemo<Bl>(() => ({ state, set, update, go, click, play }), [state, set, update, go, click, play]);

    const scene = (() => {
        switch (state.scene) {
            case "splash":
                return <Splash />;
            case "menu":
                return <MenuScene />;
            case "game":
                return <GameScreen />;
        }
    })();

    // Dark icons in the phone's bars read better over the lighter backgrounds
    const background = BACKGROUNDS[state.settings.background];
    const light = state.scene === "menu" || (state.scene === "game" && !state.match.paused && !state.match.over && (background === "sand" || background === "ocean"));

    return (
        <BlContext.Provider value={bl}>
            <PhoneMockup device={device} themeClass={`bl-game bl-${BEADS[state.settings.beads]}`} fontClass="font-fredoka font-bold" onPointerDown={startDragScroll} immersive darkBars={light}>
                <div className="relative h-full overflow-hidden bg-surface">
                    {/* Scenes keep their controls clear of the bars; their backgrounds bleed under them (bl-bleed) */}
                    <div className="h-full pt-[var(--phone-inset-top)] pb-[var(--phone-inset-bottom)]">
                        <div className="relative h-full">{scene}</div>
                    </div>
                    {wiping > 0 && (
                        <WipeDisc key={wiping} className="bl-wipe pointer-events-none absolute left-1/2 top-1/2 z-50 aspect-square w-[310%] max-w-none" />
                    )}
                </div>
            </PhoneMockup>
        </BlContext.Provider>
    );
}
