// Switch animations for the sprite pointers (PizzaCursor, CatCursor). Within a pointer, a new sprite or mood
// springs in with a little twist while the old one shrinks away. Between views, the old pointer flips away like a
// card where it is (a ghost left behind) and the new one flips in on the same spot with a burst of sparkles.
// Web Animations and CSS on transform and opacity only; with reduced motion the pointers just swap.

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where the mouse last was, so a pointer mounted by a view switch can show up at once, without waiting for a move */
export const pointer = { x: 0, y: 0, seen: false };
if (typeof window !== "undefined") {
    window.addEventListener(
        "pointermove",
        (e) => {
            if (e.pointerType !== "mouse") return;
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.seen = true;
        },
        { capture: true, passive: true },
    );
}

/** A full switch (another sprite or mood): pops in from small, overshoots, settles */
export function popIn(el: Element, from = -22) {
    if (reduce()) return;
    el.animate(
        [
            { opacity: 0, transform: `scale(0.35) rotate(${from}deg)` },
            { opacity: 1, transform: `scale(1.18) rotate(${-from / 4}deg)`, offset: 0.6 },
            { opacity: 1, transform: "scale(1) rotate(0deg)" },
        ],
        { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
    );
}

/** The old sprite on its way out */
export function popOut(el: Element) {
    if (reduce()) return;
    el.animate(
        [
            { opacity: 1, transform: "scale(1) rotate(0deg)" },
            { opacity: 0, transform: "scale(0.4) rotate(18deg)" },
        ],
        { duration: 160, easing: "cubic-bezier(0.4, 0, 1, 1)" },
    );
}

/** A light switch for quick changes (a press): a squash and spring back */
export function tap(el: Element) {
    if (reduce()) return;
    el.animate(
        [
            { transform: "scale(0.78, 0.86)" },
            { transform: "scale(1.08)", offset: 0.55 },
            { transform: "scale(1)" },
        ],
        { duration: 220, easing: "ease-out" },
    );
}

const FLIP_OUT_MS = 230;

/**
 * Called by a pointer as it unmounts (the view changed): leaves a ghost copy of it where it was, which flips away
 * like a card, spinning and shrinking. The parts that turn are marked `data-swap`.
 */
export function leave(el: HTMLElement) {
    if (reduce() || el.dataset.hidden !== undefined || el.dataset.state === "text") return;
    const ghost = el.cloneNode(true) as HTMLElement;
    ghost.classList.add("cursor-ghost");
    document.body.appendChild(ghost);
    ghost.querySelectorAll("[data-swap]").forEach((part) =>
        part.animate(
            [
                { opacity: 1, transform: "perspective(60px) rotateY(0deg) rotate(0deg) scale(1)" },
                { opacity: 0, transform: "perspective(60px) rotateY(90deg) rotate(-20deg) scale(0.55)" },
            ],
            { duration: FLIP_OUT_MS, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)", fill: "forwards" },
        ),
    );
    setTimeout(() => ghost.remove(), FLIP_OUT_MS + 40);
}

/** The new pointer flipping in where the old one left, as it lands: a spring past flat, then a burst of sparkles */
export function arriveIn(part: Element, x: number, y: number, colors: string[]) {
    if (reduce()) return;
    part.animate(
        [
            { opacity: 0, transform: "perspective(60px) rotateY(-90deg) rotate(20deg) scale(0.55)" },
            { opacity: 1, transform: "perspective(60px) rotateY(14deg) rotate(-6deg) scale(1.25)", offset: 0.6 },
            { opacity: 1, transform: "perspective(60px) rotateY(0deg) rotate(0deg) scale(1)" },
        ],
        { duration: 420, delay: FLIP_OUT_MS - 40, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "backwards" },
    );
    setTimeout(() => burst(x, y, colors), FLIP_OUT_MS + 120);
}

/** Sparkles (little diamonds) shooting out from a point and fading */
function burst(x: number, y: number, colors: string[]) {
    const count = 10;
    for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 16 + Math.random() * 14;
        const size = 3 + Math.random() * 3;
        el.className = "cursor-spark";
        el.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;animation-delay:${Math.round(Math.random() * 60)}ms`;
        el.addEventListener("animationend", () => el.remove(), { once: true });
        document.body.appendChild(el);
    }
}
