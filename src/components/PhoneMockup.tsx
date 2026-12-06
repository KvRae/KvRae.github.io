import { type ReactNode, useEffect, useState } from "react";
import { MdBatteryFull, MdSignalCellularAlt, MdWifi } from "react-icons/md";

function useTunisClock() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 30_000);
        return () => clearInterval(id);
    }, []);
    return now.toLocaleTimeString("en-US", { timeZone: "Africa/Tunis", hour12: false, hour: "2-digit", minute: "2-digit" });
}

/** Generic phone frame: status bar (Tunis time), punch-hole camera, scrollable screen, gesture bar. */
export default function PhoneMockup({ children, className = "" }: { children: ReactNode; className?: string }) {
    const time = useTunisClock();

    return (
        <div
            className={`relative w-[280px] rounded-[2.75rem] border border-outline bg-[#0a0a0b] p-2.5 shadow-[0_30px_80px_-20px_rgba(244,206,20,0.25)] ${className}`}
        >
            <div className="relative flex h-[570px] flex-col overflow-hidden rounded-[2.25rem] bg-surface-container-low">
                {/* Status bar */}
                <div className="flex shrink-0 items-center justify-between px-6 pt-3 pb-1 text-[11px] font-medium text-on-surface">
                    <span className="font-mono">{time}</span>
                    <span className="absolute left-1/2 top-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-outline-variant" />
                    <span className="flex items-center gap-1">
                        <MdWifi size={13} />
                        <MdSignalCellularAlt size={13} />
                        <MdBatteryFull size={13} className="rotate-90" />
                    </span>
                </div>

                <div className="flex-1 overflow-hidden">{children}</div>

                {/* Gesture bar */}
                <div className="flex shrink-0 justify-center pb-2.5 pt-2">
                    <span className="h-1 w-24 rounded-full bg-on-surface/70" />
                </div>
            </div>
        </div>
    );
}
