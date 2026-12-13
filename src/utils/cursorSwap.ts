// Switch animations for the sprite pointers (PizzaCursor, CatCursor): the new look springs in with a little twist,
// the old one shrinks away. Web Animations on transform and opacity only, skipped with reduced motion.

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A full switch (another sprite or pose): pops in from small, overshoots, settles */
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
