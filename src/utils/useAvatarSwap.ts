import { useEffect, useState } from "react";

const AUTO_MS = 4200;

/**
 * The avatar flips between the pixel "KvRae" avatar and the real photo ("Karam Mannai"). It switches on its own
 * every few seconds; hovering or focusing it shows the photo and holds it, and a tap flips it (touch screens).
 * With reduced motion it only changes when asked.
 */
export function useAvatarSwap() {
    const [real, setReal] = useState(false);
    const [held, setHeld] = useState(false);

    useEffect(() => {
        if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const id = setInterval(() => setReal((r) => !r), AUTO_MS);
        return () => clearInterval(id);
    }, [held]);

    const hold = () => {
        setHeld(true);
        setReal(true);
    };
    const release = () => setHeld(false);

    return {
        real,
        bind: {
            onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && hold(),
            onPointerLeave: (e: { pointerType: string }) => e.pointerType === "mouse" && release(),
            onFocus: hold,
            onBlur: release,
            onClick: () => setReal((r) => !r),
        },
    };
}
