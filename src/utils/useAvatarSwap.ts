import { useEffect, useState } from "react";

/** The alias (and its joke title) only flashes by; the real name and role hold */
const ALIAS_MS = 1600;
const REAL_MS = 6000;

/**
 * The avatar flips between the pixel "KvRae" avatar and the real photo ("Karam Mannai"). It switches on its own
 * (the alias briefly, the real photo and role much longer, so the joke title never reads as the real one); hovering or focusing it shows the photo and holds it, and a tap flips it (touch screens).
 * With reduced motion it only changes when asked.
 */
export function useAvatarSwap() {
    const [real, setReal] = useState(false);
    const [held, setHeld] = useState(false);

    useEffect(() => {
        if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const id = setTimeout(() => setReal((r) => !r), real ? REAL_MS : ALIAS_MS);
        return () => clearTimeout(id);
    }, [held, real]);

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
