import { useEffect, useRef, useState } from "react";
import type { DebugSession } from "../debug.ts";
import { FILE_BY_ID } from "../files.tsx";
import { Shape } from "../phone/shapes.tsx";
import { DuckIcon } from "./RubberDuck.tsx";
import { unlock } from "../../utils/achievements.ts";

/** What the duck says each time the debugger stops on a line ({line} and {file} are filled in) */
const TIPS = [
    "Paused on line {line}. Explain it to me, one line at a time.",
    "Quack. Is that variable really what you think it is?",
    "Have you tried printing it? Quack.",
    "Off by one? Count again. I'll wait.",
    "It worked yesterday. Quack: what changed?",
    "Read the error message. The whole thing. Quack.",
    "{file}, line {line}. Looks innocent. They always do.",
    "Step over, not around. Quack.",
];
const PECKS = ["Quack!", "QUACK.", "quack?", "Quack quack!", "…quack."];
const LEAVE_MS = 320;

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A rubber duck that keeps you company while a debug session runs, in M3 Expressive style: it springs in at the
 * editor's bottom-left corner (over the code in Split, clear of the device preview, above its layers) on a slowly turning cookie shape, bobs on a wavy line of water, hops and says a tip each time the
 * debugger stops on a new line, quacks with a squash when clicked, and pops away when the session ends.
 * Transform and opacity only (debug-duck-* in index.css); still with reduced motion.
 */
export default function DebugDuck({ session }: { session: DebugSession | null }) {
    const active = !!session;
    const [mounted, setMounted] = useState(active);
    const [say, setSay] = useState<{ id: number; text: string } | null>(null);
    const body = useRef<HTMLButtonElement>(null);
    const lastStop = useRef<string | null>(null);

    // Stay mounted for the exit animation
    useEffect(() => {
        if (active) return setMounted(true);
        const id = window.setTimeout(() => setMounted(false), LEAVE_MS);
        lastStop.current = null;
        return () => clearTimeout(id);
    }, [active]);

    const hop = (squash = false) => {
        if (reduced() || !body.current) return;
        body.current.animate(
            squash
                ? [{ transform: "scale(1)" }, { transform: "scale(1.18, 0.8)", offset: 0.3 }, { transform: "scale(0.94, 1.08)", offset: 0.6 }, { transform: "scale(1)" }]
                : [{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(-16px) rotate(-8deg) scale(1.05)", offset: 0.4 }, { transform: "translateY(0) scale(1.1, 0.88)", offset: 0.75 }, { transform: "translateY(0) rotate(0)" }],
            { duration: squash ? 360 : 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
        );
    };

    // A new stop: hop and say something about it
    useEffect(() => {
        if (!session) return;
        const stop = session.line ? `${session.fileId}:${session.line}` : "running";
        if (stop === lastStop.current) return;
        lastStop.current = stop;
        const file = FILE_BY_ID[session.fileId]?.name ?? session.fileId;
        const text = session.line ? pick(TIPS).replace(/\{line\}/g, String(session.line)).replace(/\{file\}/g, file) : "Running… I'll quack when it stops.";
        setSay({ id: Date.now(), text });
        hop();
    }, [session]);

    if (!mounted) return null;
    return (
        <div className={`debug-duck pointer-events-none absolute bottom-4 left-5 z-[55] flex flex-row-reverse items-end justify-end gap-2 ${active ? "" : "debug-duck-leave"}`} aria-live="polite">
            {say && (
                <p key={say.id} className="debug-duck-bubble mb-14 max-w-[220px] rounded-[20px] rounded-bl-md bg-surface-container-high px-3.5 py-2.5 font-sans text-[13px] font-medium leading-snug text-on-surface shadow-lg">
                    {say.text}
                </p>
            )}
            <div className="relative grid h-[104px] w-[104px] place-items-center">
                <Shape name="cookie9" className="debug-duck-shape absolute inset-0 h-full w-full fill-primary-container" />
                <Shape name="sunny" className="debug-duck-ring absolute inset-[-8px] h-[120px] w-[120px] fill-none stroke-primary/40 [stroke-width:3]" />
                {/* Water: a wave that scrolls under the duck, clipped to the shape's lower half */}
                <div className="absolute inset-x-3 bottom-4 h-5 overflow-hidden rounded-b-full" aria-hidden>
                    <svg className="debug-duck-wave h-5 w-[200%]" viewBox="0 0 160 20" preserveAspectRatio="none">
                        <path d="M0 8 Q10 2 20 8 T40 8 T60 8 T80 8 T100 8 T120 8 T140 8 T160 8 V20 H0 Z" className="fill-tertiary/45" />
                    </svg>
                </div>
                <button
                    ref={body}
                    type="button"
                    onClick={() => {
                        setSay({ id: Date.now(), text: pick(PECKS) });
                        hop(true);
                        unlock("quack");
                    }}
                    aria-label="Rubber duck: quack"
                    title="Quack"
                    className="pointer-events-auto relative -mt-2"
                >
                    <span className="debug-duck-bob block">
                        <DuckIcon size={64} />
                    </span>
                </button>
            </div>
        </div>
    );
}
