import { type CSSProperties, type PointerEvent, type ReactNode, type Ref, useEffect, useState } from "react";
import { MdBatteryFull, MdSignalCellularAlt, MdWifi } from "react-icons/md";
import { DEFAULT_DEVICE, type Device } from "../ide/devices.ts";

function useTunisClock() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(id);
    }, []);
    return now.toLocaleTimeString("en-US", { timeZone: "Africa/Tunis", hour12: false, hour: "2-digit", minute: "2-digit" });
}

interface PhoneMockupProps {
    children: ReactNode;
    /** Frame profile (size, corners, navigation layout); defaults to the medium phone */
    device?: Device;
    /** Pinned under the screen content, above the gesture bar (e.g. a navigation bar) */
    bottomBar?: ReactNode;
    /** Pinned to the left of the screen content (e.g. a navigation rail on wide devices) */
    sideBar?: ReactNode;
    /** Color scheme scope for everything on the screen (.m3-dark / .m3-light) */
    themeClass?: string;
    /** Font of the app on the screen; Android's system font unless the app ships its own */
    fontClass?: string;
    onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
    /** Covers the whole screen, bars included (e.g. an app launch screen) */
    overlay?: ReactNode;
    /**
     * Edge to edge, like a fullscreen game: the content fills the whole screen and the status and gesture bars are
     * drawn over it, transparent. Their heights are --phone-inset-top/--phone-inset-bottom, to keep content clear.
     */
    immersive?: boolean;
    /** Dark status and gesture bars, for an immersive app with a light background */
    darkBars?: boolean;
    className?: string;
    /** Replaces the status bar's right-hand icons (e.g. airplane mode) */
    statusIcons?: ReactNode;
    /** Makes the status bar a handle (e.g. to pull down a notification shade) */
    onStatusBarPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
    /** The screen element (the .phone-screen that hosts overlays) */
    screenRef?: Ref<HTMLDivElement>;
}

/**
 * Device frame: status bar (Tunis time), camera, screen, gesture bar. Sized to the viewport height;
 * switching devices animates the frame to its new size.
 */
export default function PhoneMockup({
    children,
    device = DEFAULT_DEVICE,
    bottomBar,
    sideBar,
    themeClass = "m3-dark",
    fontClass = "font-phone",
    onPointerDown,
    overlay,
    immersive = false,
    darkBars = false,
    className = "",
    statusIcons,
    onStatusBarPointerDown,
    screenRef,
}: PhoneMockupProps) {
    const time = useTunisClock();
    const tablet = device.id === "tablet";

    const phase = device.foldPhase;

    return (
        // The wrapper always renders (so the screen never remounts); the fold flap swings over it
        <div className={`device-fold relative shrink-0 ${phase ? `is-${phase}` : ""}`}>
        <div
            data-tour="phone"
            className={`device-frame relative shrink-0 border border-[#3a3a3c] bg-[#0a0a0b] shadow-[0_30px_80px_-20px_rgba(244,206,20,0.25)] ${device.frame} ${phase ? `is-${phase}` : ""} ${className}`}
        >
            {/* Tablets keep the camera in the bezel */}
            {tablet && <span className="absolute left-1/2 top-[5px] h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#1c1c1f] ring-1 ring-white/10" />}
            <div
                ref={screenRef}
                className={`${themeClass} @container/phone phone-screen device-screen relative flex flex-col overflow-hidden bg-surface ${fontClass} text-on-surface ${device.screen}`}
                onPointerDown={onPointerDown}
                style={immersive ? ({ "--phone-inset-top": "34px", "--phone-inset-bottom": "20px" } as CSSProperties) : undefined}
            >
                {/* Status bar */}
                <div
                    onPointerDown={onStatusBarPointerDown}
                    className={`flex shrink-0 items-center justify-between px-6 pb-1 pt-3 text-[11px] font-medium transition-colors duration-300 ${immersive ? `pointer-events-none absolute inset-x-0 top-0 z-40 ${darkBars ? "text-black/75" : "text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.6)]"}` : "bg-surface text-on-surface"} ${onStatusBarPointerDown ? "cursor-grab touch-none select-none" : ""}`}
                >
                    <span>{time}</span>
                    {!tablet && <span className="absolute left-1/2 top-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />}
                    <span className="flex items-center gap-1">
                        {statusIcons ?? (
                            <>
                                <MdWifi size={13} />
                                <MdSignalCellularAlt size={13} />
                                <MdBatteryFull size={13} className="rotate-90" />
                            </>
                        )}
                    </span>
                </div>

                <div className="relative flex min-h-0 flex-1">
                    {sideBar}
                    <div className="relative min-w-0 flex-1">{children}</div>
                </div>

                <div className={immersive ? "pointer-events-none absolute inset-x-0 bottom-0 z-40" : bottomBar ? "bg-surface-container" : "bg-surface"}>
                    {bottomBar}
                    {/* Gesture bar */}
                    <div className="flex justify-center pb-2 pt-1.5">
                        <span className={`h-1 w-24 rounded-full ${immersive ? (darkBars ? "bg-black/60" : "bg-white/80 shadow-[0_0_2px_rgb(0_0_0/0.5)]") : "bg-on-surface/60"}`} />
                    </div>
                </div>

                {/* Foldable hinge crease */}
                {device.fold && <span className="pointer-events-none absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/15 to-transparent" aria-hidden />}
                {overlay}
                {/* Folding: the half that stays dims as the other closes over it; waking: the cover screen turns on */}
                {phase === "folding" && <span className="fold-shade pointer-events-none absolute inset-0 z-50 bg-black" aria-hidden />}
                {phase === "waking" && <span className="fold-wake pointer-events-none absolute inset-0 z-50 bg-black" aria-hidden />}
            </div>
        </div>
        {(phase === "folding" || phase === "unfolding") && (
            <span className={`fold-flap ${phase === "folding" ? "is-closing" : "is-opening"}`} aria-hidden>
                {/* Inner side: the right half of the big screen, switched off */}
                <span className="fold-face fold-front">
                    <span className="fold-glass" />
                </span>
                {/* Outer side: the back of the device with its cover screen */}
                <span className="fold-face fold-back">
                    <span className="fold-cover" />
                    <span className="absolute left-1/2 top-3 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
                </span>
            </span>
        )}
        </div>
    );
}
