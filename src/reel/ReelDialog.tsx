import { useEffect, useRef } from "react";
import ReelPlayer from "./ReelPlayer.tsx";

/** The intro reel in a full-screen dialog (the Profile's "Watch intro"). Rendered inside the app root, like the other dialogs, so it keeps the view's pointer. */
export default function ReelDialog({ onClose }: { onClose: () => void }) {
    const panel = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        panel.current?.querySelector<HTMLElement>("[role=region]")?.focus();
        return () => opener?.focus();
    }, []);
    return (
        <div className="fixed inset-0 z-[55] grid place-items-center bg-black/80 p-3 backdrop-blur-sm sm:p-8" onClick={onClose}>
            <div ref={panel} role="dialog" aria-modal="true" aria-label="Intro video" className="ov-pop w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
                <ReelPlayer autoPlay onClose={onClose} className="shadow-2xl" />
            </div>
        </div>
    );
}
