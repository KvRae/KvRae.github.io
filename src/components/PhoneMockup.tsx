import { type PointerEvent, type ReactNode, useEffect, useState } from "react";
import { MdBatteryFull, MdSignalCellularAlt, MdWifi } from "react-icons/md";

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
    /** Pinned under the screen content, above the gesture bar (e.g. a navigation bar) */
    bottomBar?: ReactNode;
    /** Color scheme scope for everything on the screen (.m3-dark / .m3-light) */
    themeClass?: string;
    onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
    /** Covers the whole screen, bars included (e.g. an app launch screen) */
    overlay?: ReactNode;
    className?: string;
}

/** Generic phone frame: status bar (Tunis time), punch-hole camera, screen, gesture bar. Sized to the viewport height. */
export default function PhoneMockup({ children, bottomBar, themeClass = "m3-dark", onPointerDown, overlay, className = "" }: PhoneMockupProps) {
    const time = useTunisClock();

    return (
        <div data-tour="phone" className={`relative w-[280px] shrink-0 rounded-[2.75rem] border border-[#3a3a3c] bg-[#0a0a0b] p-2.5 shadow-[0_30px_80px_-20px_rgba(244,206,20,0.25)] ${className}`}>
            <div
                className={`${themeClass} phone-screen relative flex h-[clamp(470px,calc(100dvh-400px),620px)] flex-col overflow-hidden rounded-[2.25rem] bg-surface font-sans text-on-surface transition-colors duration-300`}
                onPointerDown={onPointerDown}
            >
                {/* Status bar */}
                <div className="flex shrink-0 items-center justify-between bg-surface px-6 pb-1 pt-3 text-[11px] font-medium text-on-surface transition-colors duration-300">
                    <span>{time}</span>
                    <span className="absolute left-1/2 top-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
                    <span className="flex items-center gap-1">
                        <MdWifi size={13} />
                        <MdSignalCellularAlt size={13} />
                        <MdBatteryFull size={13} className="rotate-90" />
                    </span>
                </div>

                <div className="relative min-h-0 flex-1">{children}</div>

                <div className={bottomBar ? "bg-surface-container" : "bg-surface"}>
                    {bottomBar}
                    {/* Gesture bar */}
                    <div className="flex justify-center pb-2 pt-1.5">
                        <span className="h-1 w-24 rounded-full bg-on-surface/60" />
                    </div>
                </div>
                {overlay}
            </div>
        </div>
    );
}
