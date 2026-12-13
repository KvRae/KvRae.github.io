import { useEffect, useRef } from "react";
import slice from "../../assets/cursors/slice.svg";
import sliceHover from "../../assets/cursors/slice-hover.svg";
import sliceBite from "../../assets/cursors/slice-bite.svg";
import sliceGrab from "../../assets/cursors/slice-grab.svg";
import sliceGrabbing from "../../assets/cursors/slice-grabbing.svg";
import pizzaBaking from "../../assets/cursors/pizza-baking.svg";
import pineappleNo from "../../assets/cursors/pineapple-no.svg";
import { arriveIn, leave, pointer, popIn, popOut, tap } from "../../utils/cursorSwap.ts";

type PizzaState = "slice" | "hover" | "bite" | "grab" | "grabbing" | "baking" | "no" | "text";

/** Each sprite (32px) and its hotspot, as in the CSS cursors they replace */
const SPRITES: Record<Exclude<PizzaState, "text">, { src: string; hot: [number, number] }> = {
    slice: { src: slice, hot: [2, 2] },
    hover: { src: sliceHover, hot: [2, 2] },
    bite: { src: sliceBite, hot: [2, 2] },
    grab: { src: sliceGrab, hot: [16, 16] },
    grabbing: { src: sliceGrabbing, hot: [16, 16] },
    baking: { src: pizzaBaking, hot: [2, 2] },
    no: { src: pineappleNo, hot: [16, 16] },
};
const CLICKABLE =
    'a[href], button, select, summary, label[for], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], [role="treeitem"], .cursor-pointer';
/** Sparkles when the pizza flips in after a view switch: crust, cheese, pepperoni, basil */
const SPARKS = ["#F5C04A", "#C77B2C", "#D2402F", "#FFE68A", "#3E9B4F"];
const TEXT = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea, [contenteditable="true"]';

/** The same order as the CSS cursors: text < disabled < baking < grabbing < grab < pressed < hover */
function stateFor(el: Element | null, pressed: boolean): PizzaState {
    if (!el) return "slice";
    if (el.closest(TEXT)) return "text";
    if (el.closest(':disabled, [aria-disabled="true"]')) return "no";
    if (el.closest(".pizza-cursor[data-baking]")) return "baking";
    if (el.closest(".cursor-grabbing")) return "grabbing";
    if (el.closest(".cursor-grab")) return pressed ? "grabbing" : "grab";
    if (el.closest(CLICKABLE)) return pressed ? "bite" : "hover";
    return "slice";
}

/**
 * The IDE's pizza pointer as a sprite that follows the mouse (html[data-pizza-live] hides the system cursor), so
 * switching sprites can animate: the new one pops in with a twist while the old one shrinks away (two layers
 * that take turns), and a press only squashes. Switching from the Profile flips the cat away and the pizza in where
 * the mouse is (cursorSwap.ts). Until it mounts, the CSS cursors in index.css stand in.
 */
export default function PizzaCursor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const root = document.documentElement;
        root.setAttribute("data-pizza-live", "");
        const layers = Array.from(el.querySelectorAll<HTMLImageElement>(".pizza-sprite-img"));
        let front = 0;
        let shown: PizzaState | null = null;
        let pressed = false;
        let target: Element | null = null;
        let visible = false;

        const show = (s: PizzaState) => {
            if (s === shown) return;
            const prev = shown;
            shown = s;
            el.dataset.state = s;
            if (s === "text") return;
            const { src, hot } = SPRITES[s];
            // A press (hover ↔ bite, grab ↔ grabbing) keeps the layer and squashes it; anything else swaps layers
            const quick = (prev === "hover" && s === "bite") || (prev === "bite" && s === "hover") || (prev === "grab" && s === "grabbing") || (prev === "grabbing" && s === "grab");
            if (quick) {
                const img = layers[front];
                img.src = src;
                img.style.translate = `${-hot[0]}px ${-hot[1]}px`;
                tap(img);
                return;
            }
            const out = layers[front];
            front = 1 - front;
            const img = layers[front];
            img.getAnimations().forEach((a) => a.cancel());
            img.src = src;
            img.style.translate = `${-hot[0]}px ${-hot[1]}px`;
            img.style.opacity = "1";
            out.getAnimations().forEach((a) => a.cancel());
            out.style.opacity = "0";
            if (!visible) return;
            if (prev && prev !== "text") popOut(out);
            popIn(img);
        };
        const update = () => show(stateFor(target, pressed));

        // Mounted by a view switch: show up at once where the mouse is, flipping in as the cat flips away
        if (pointer.seen) {
            el.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
            target = document.elementFromPoint(pointer.x, pointer.y);
            update();
            visible = true;
            delete el.dataset.hidden;
            if (shown !== "text") arriveIn(layers[front], pointer.x, pointer.y, SPARKS);
        }

        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") {
                el.dataset.hidden = "";
                visible = false;
                return;
            }
            el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
            if (!visible) {
                // Back in (or the first move after switching to the IDE): pop the current sprite in
                visible = true;
                delete el.dataset.hidden;
                target = e.target instanceof Element ? e.target : null;
                update();
                if (shown && shown !== "text") popIn(layers[front]);
                return;
            }
            if (e.target !== target || pressed) {
                target = e.target instanceof Element ? e.target : null;
                update();
            }
        };
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            pressed = true;
            update();
        };
        const onUp = () => {
            pressed = false;
            update();
        };
        const onOut = (e: PointerEvent) => {
            if (!e.relatedTarget) {
                el.dataset.hidden = "";
                visible = false;
            }
        };
        const onBlur = () => {
            el.dataset.hidden = "";
            visible = false;
        };
        // A build starts and ends without the mouse moving: follow the app root's data-baking
        const area = el.closest(".pizza-cursor");
        const observer = new MutationObserver(update);
        if (area) observer.observe(area, { attributes: true, attributeFilter: ["data-baking"] });

        window.addEventListener("pointermove", onMove, { capture: true, passive: true });
        window.addEventListener("pointerdown", onDown, true);
        window.addEventListener("pointerup", onUp, true);
        window.addEventListener("pointercancel", onUp, true);
        document.addEventListener("pointerout", onOut, true);
        window.addEventListener("blur", onBlur);
        return () => {
            // Switching to the Profile: the pizza flips away where it is
            leave(el);
            root.removeAttribute("data-pizza-live");
            observer.disconnect();
            window.removeEventListener("pointermove", onMove, true);
            window.removeEventListener("pointerdown", onDown, true);
            window.removeEventListener("pointerup", onUp, true);
            window.removeEventListener("pointercancel", onUp, true);
            document.removeEventListener("pointerout", onOut, true);
            window.removeEventListener("blur", onBlur);
        };
    }, []);

    return (
        <div ref={ref} className="pizza-sprite" data-hidden="" aria-hidden>
            <img className="pizza-sprite-img" data-swap="" src={slice} alt="" width={32} height={32} draggable={false} style={{ translate: "-2px -2px" }} />
            <img className="pizza-sprite-img" data-swap="" src={slice} alt="" width={32} height={32} draggable={false} style={{ translate: "-2px -2px", opacity: 0 }} />
        </div>
    );
}
