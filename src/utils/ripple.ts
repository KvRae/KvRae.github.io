import type { PointerEvent } from "react";
import { screenScale } from "./screenScale.ts";

/** Material touch ripple: grows from the press point inside the nearest element with a state layer (.m3-state). */
export function spawnRipple(e: PointerEvent<HTMLElement>) {
    const host = (e.target as HTMLElement).closest<HTMLElement>(".m3-state");
    if (!host) return;
    const rect = host.getBoundingClientRect();
    // On-screen pixels back to the phone's own, when the emulator is zoomed to fit
    const scale = screenScale(host);
    const size = Math.hypot(host.offsetWidth, host.offsetHeight) * 2;
    const wave = document.createElement("span");
    wave.className = "m3-ripple-wave";
    Object.assign(wave.style, {
        width: `${size}px`,
        height: `${size}px`,
        left: `${(e.clientX - rect.left) / scale - size / 2}px`,
        top: `${(e.clientY - rect.top) / scale - size / 2}px`,
    });
    host.appendChild(wave);
    wave.addEventListener("animationend", () => wave.remove());
}
