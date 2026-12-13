import { useEffect } from "react";

// Crust, cheese, pepperoni and basil: the bits that fall off the pizza cursor's slice when you click.
const CRUMBS = ["#C77B2C", "#F5C04A", "#D2402F", "#EDB46C", "#3E9B4F"];

/** Every mouse click inside a .pizza-cursor area (the IDE and the dialogs) drops a few pizza crumbs from the cursor's tip. */
export default function PizzaCrumbs() {
    useEffect(() => {
        if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)");
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0 || reduce.matches) return;
            if (!(e.target instanceof Element) || !e.target.closest(".pizza-cursor")) return;
            const count = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                const el = document.createElement("span");
                const size = 2.5 + Math.random() * 2.5;
                // Fan out down and to the right, away from the tip, like crumbs falling off the bite.
                const angle = (-20 + Math.random() * 130) * (Math.PI / 180);
                const dist = 10 + Math.random() * 16;
                el.className = "pizza-crumb";
                el.style.cssText = `left:${e.clientX - size / 2}px;top:${e.clientY - size / 2}px;width:${size}px;height:${size}px;background:${CRUMBS[i % CRUMBS.length]};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;--r:${Math.round(Math.random() * 360 - 180)}deg`;
                el.addEventListener("animationend", () => el.remove(), { once: true });
                document.body.appendChild(el);
            }
        };
        document.addEventListener("pointerdown", onDown, true);
        return () => document.removeEventListener("pointerdown", onDown, true);
    }, []);
    return null;
}
