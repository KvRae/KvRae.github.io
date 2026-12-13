import { useEffect } from "react";

// What falls off the pointer on a click: crust, cheese, pepperoni and basil from the pizza (IDE and dialogs),
// rainbow sprinkles and mint drops from the ice-cream cone (Profile view).
const PIZZA = ["#C77B2C", "#F5C04A", "#D2402F", "#EDB46C", "#3E9B4F"];
const CONE = ["#F2558C", "#F4CE14", "#4FA3F7", "#A6E8B8", "#F2558C", "#7FD08F"];

/** Every mouse click inside a .pizza-cursor or .cone-cursor area drops a few crumbs (or sprinkles) from the cursor's tip. */
export default function CursorCrumbs() {
    useEffect(() => {
        if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)");
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0 || reduce.matches) return;
            // The nearest area wins, so a pizza dialog over the Profile still drops pizza crumbs.
            const area = e.target instanceof Element ? e.target.closest(".pizza-cursor, .cone-cursor") : null;
            if (!area) return;
            const cone = area.classList.contains("cone-cursor");
            const colors = cone ? CONE : PIZZA;
            const count = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                const el = document.createElement("span");
                const size = 2.5 + Math.random() * 2.5;
                // Sprinkles are little rods, crumbs are chunks
                const w = cone && i % 3 !== 2 ? size * 1.9 : size;
                const h = cone && i % 3 !== 2 ? size * 0.75 : size;
                // Fan out down and to the right, away from the tip, like crumbs falling off the bite.
                const angle = (-20 + Math.random() * 130) * (Math.PI / 180);
                const dist = 10 + Math.random() * 16;
                el.className = "pizza-crumb";
                el.style.cssText = `left:${e.clientX - w / 2}px;top:${e.clientY - h / 2}px;width:${w}px;height:${h}px;background:${colors[i % colors.length]};--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist}px;--r:${Math.round(Math.random() * 360 - 180)}deg`;
                el.addEventListener("animationend", () => el.remove(), { once: true });
                document.body.appendChild(el);
            }
        };
        document.addEventListener("pointerdown", onDown, true);
        return () => document.removeEventListener("pointerdown", onDown, true);
    }, []);
    return null;
}
