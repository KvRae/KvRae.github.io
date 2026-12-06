import { useEffect } from "react";

/**
 * Disables pull-to-refresh / overscroll and double-tap zoom on mobile while the calling
 * screen is mounted (and `enabled`). Optionally locks body scrolling too.
 */
export default function usePreventOverscroll({ enabled = true, lockScroll = false } = {}) {
    useEffect(() => {
        if (!enabled) return;

        const { body, documentElement } = document;
        body.style.overscrollBehavior = "none";
        documentElement.style.overscrollBehavior = "none";
        if (lockScroll) body.style.overflow = "hidden";

        let lastTouchEnd = 0;
        const preventZoom = (e: TouchEvent) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) e.preventDefault();
            lastTouchEnd = now;
        };
        document.addEventListener("touchend", preventZoom, { passive: false });

        return () => {
            body.style.overscrollBehavior = "";
            documentElement.style.overscrollBehavior = "";
            if (lockScroll) body.style.overflow = "";
            document.removeEventListener("touchend", preventZoom);
        };
    }, [enabled, lockScroll]);
}
