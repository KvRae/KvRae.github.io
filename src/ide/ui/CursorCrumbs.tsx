import { useEffect } from "react";

// What falls off the pointer on a click: crust, cheese, pepperoni and basil from the pizza (IDE view),
// little tufts of fur from the cat (Profile view).
const PIZZA = ["#C77B2C", "#F5C04A", "#D2402F", "#EDB46C", "#3E9B4F"];
const FUR = ["#FFC56B", "#F2963A", "#FFE9C7", "#EE8A2E", "#FFFFFF"];

/** Every mouse click inside a .pizza-cursor or .cat-cursor area throws a few crumbs (or tufts of fur) from the cursor's tip. */
export default function CursorCrumbs() {
    useEffect(() => {
        if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)");
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0 || reduce.matches) return;
            // The nearest area decides: crumbs in the IDE, fur in the Profile (dialogs included).
            const area = e.target instanceof Element ? e.target.closest(".pizza-cursor, .cat-cursor") : null;
            if (!area) return;
            const cat = area.classList.contains("cat-cursor");
            const colors = cat ? FUR : PIZZA;
            const count = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                const el = document.createElement("span");
                const size = 2.5 + Math.random() * 2.5;
                // Fur tufts are a bit bigger and soft, crumbs are chunks
                const w = cat ? size * 1.3 : size;
                const h = w;
                // Fan out down and to the right, away from the tip, like crumbs falling off the bite.
                const angle = (-20 + Math.random() * 130) * (Math.PI / 180);
                const dist = 10 + Math.random() * 16;
                el.className = cat ? "pizza-crumb pizza-fur" : "pizza-crumb";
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
