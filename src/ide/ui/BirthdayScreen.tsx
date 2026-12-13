import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Shape } from "../phone/shapes.tsx";
import { CatHead } from "./AppEasterEggs.tsx";
import slice from "../../assets/cursors/slice.svg";
import { unlock } from "../../utils/achievements.ts";

const CANDLES = 3;
/** Confetti cycles through the M3 roles, so it follows the scheme */
const CONFETTI = ["bg-primary", "bg-secondary", "bg-tertiary", "bg-primary-container", "bg-tertiary-container", "bg-error"];
const SPRINKLES = ["bg-primary", "bg-secondary", "bg-tertiary", "bg-error", "bg-on-tertiary-container"];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Karam's birthday (June 8): a full-screen celebration over the app, in the M3 dark scheme. A cake built from
 * expressive shapes with candles you blow out one by one (click a flame) or all at once; when the last one goes out,
 * confetti falls and the site's cat (in a party hat) and the pizza slice slide in. No age is shown. Esc or
 * "Continue to the portfolio" closes it; "Send birthday wishes" opens the feedback dialog.
 */
export function BirthdayScreen({ onClose, onWish }: { onClose: () => void; onWish: () => void }) {
    const [lit, setLit] = useState<boolean[]>(() => Array(CANDLES).fill(true));
    const out = lit.every((l) => !l);
    const primary = useRef<HTMLButtonElement>(null);
    const timers = useRef<number[]>([]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    // The main button moves from "blow" to "continue": keep it focused
    useEffect(() => primary.current?.focus(), [out]);
    useEffect(() => {
        if (out) unlock("birthday");
    }, [out]);

    const blow = (i: number) => setLit((l) => l.map((v, j) => (j === i ? false : v)));
    const blowAll = () => {
        const step = reducedMotion() ? 0 : 180;
        lit.forEach((on, i) => on && timers.current.push(window.setTimeout(() => blow(i), i * step)));
    };

    return (
        <div
            className="m3-dark egg-bday fixed inset-0 z-[86] flex items-center justify-center overflow-hidden bg-surface font-sans text-on-surface"
            role="dialog"
            aria-modal="true"
            aria-labelledby="egg-bday-title"
        >
            {/* Expressive shapes turning slowly at the edges */}
            <Shape name="sunny" className="egg-bday-spin pointer-events-none absolute -left-24 -top-24 h-80 w-80 fill-primary/15" />
            <Shape name="flower" className="egg-bday-spin-rev pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 fill-tertiary/15" />
            <Shape name="cookie4" className="egg-bday-spin pointer-events-none absolute bottom-16 left-10 h-24 w-24 fill-secondary/20" />
            <Shape name="cookie9" className="egg-bday-spin-rev pointer-events-none absolute right-16 top-20 h-20 w-20 fill-primary-container/60" />

            <div className="relative flex max-w-xl flex-col items-center px-6 text-center">
                <p className="egg-bday-rise m3x-label rounded-full bg-tertiary-container px-4 py-1.5 text-[14px] font-bold text-on-tertiary-container" style={{ "--i": 0 } as CSSProperties}>
                    June 8 · a special day
                </p>
                <h1 id="egg-bday-title" className="egg-bday-rise mt-4 text-[clamp(30px,6vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]" style={{ "--i": 1 } as CSSProperties}>
                    It's Karam's birthday today <span aria-hidden>🎂</span>
                </h1>
                <p className="egg-bday-rise mt-3 max-w-md text-[16px] leading-relaxed text-on-surface-variant" style={{ "--i": 2 } as CSSProperties}>
                    {out
                        ? "Wish made! Thanks for stopping by on the big day. The cat and the pizza say hi too."
                        : "One more trip around the sun, powered by coffee and Kotlin. Make a wish and blow out the candles."}
                </p>

                {/* The cake: candles, two tiers with frosting and sprinkles, a plate */}
                <div className="egg-bday-rise relative mt-8 flex flex-col items-center" style={{ "--i": 3 } as CSSProperties}>
                    <div className="flex items-end gap-6">
                        {lit.map((on, i) => (
                            <div key={i} className="relative flex flex-col items-center">
                                <button
                                    type="button"
                                    onClick={() => blow(i)}
                                    disabled={!on}
                                    aria-label={on ? `Blow out candle ${i + 1}` : `Candle ${i + 1} is out`}
                                    className="relative grid h-9 w-8 place-items-end justify-center"
                                >
                                    {on ? <span className="egg-bday-flame block h-6 w-4 bg-primary" /> : <span className="egg-bday-smoke block h-5 w-2 rounded-full bg-on-surface-variant/40" />}
                                </button>
                                <span className="egg-bday-candle block h-12 w-3 rounded-t-md bg-secondary" />
                            </div>
                        ))}
                    </div>
                    <div className="relative h-14 w-44 rounded-t-[28px] rounded-b-lg bg-primary-container">
                        <div className="absolute inset-x-2 top-0 flex justify-between" aria-hidden>
                            {Array.from({ length: 7 }, (_, i) => (
                                <span key={i} className="block h-5 w-5 rounded-b-full bg-on-primary-container/90" style={{ height: 12 + (i % 3) * 6 }} />
                            ))}
                        </div>
                    </div>
                    <div className="relative -mt-1 h-16 w-60 overflow-hidden rounded-t-xl rounded-b-[22px] bg-tertiary-container">
                        {Array.from({ length: 14 }, (_, i) => (
                            <span
                                key={i}
                                aria-hidden
                                className={`absolute block h-1.5 w-3 rounded-full ${SPRINKLES[i % SPRINKLES.length]}`}
                                style={{ left: `${6 + ((i * 37) % 88)}%`, top: `${20 + ((i * 53) % 60)}%`, transform: `rotate(${(i * 47) % 180}deg)` }}
                            />
                        ))}
                    </div>
                    <div className="h-3 w-72 rounded-full bg-outline-variant" />

                    {/* After the wish: the cat (party hat on) and the pizza slide in from the sides */}
                    {out && (
                        <>
                            <div className="egg-bday-cat absolute -left-20 bottom-0 sm:-left-28" aria-hidden>
                                <span className="egg-bday-hat absolute left-1/2 top-[-18px] block h-7 w-6 -translate-x-1/2 bg-tertiary" />
                                <CatHead size={72} />
                            </div>
                            <img src={slice} alt="" aria-hidden width={56} height={56} draggable={false} className="egg-bday-pizza absolute -right-16 bottom-2 sm:-right-24" />
                        </>
                    )}
                </div>

                <div className="egg-bday-rise mt-10 flex flex-wrap justify-center gap-3" style={{ "--i": 4 } as CSSProperties}>
                    {out ? (
                        <button ref={primary} type="button" onClick={onClose} className="ov-press rounded-full bg-primary px-6 py-3 text-[15px] font-bold text-on-primary">
                            Continue to the portfolio
                        </button>
                    ) : (
                        <button ref={primary} type="button" onClick={blowAll} className="ov-press rounded-full bg-primary px-6 py-3 text-[15px] font-bold text-on-primary">
                            Make a wish & blow
                        </button>
                    )}
                    <button type="button" onClick={onWish} className="ov-press rounded-full bg-secondary-container px-6 py-3 text-[15px] font-bold text-on-secondary-container">
                        Send birthday wishes
                    </button>
                    {!out && (
                        <button type="button" onClick={onClose} className="rounded-full px-4 py-3 text-[14px] font-semibold text-on-surface-variant hover:text-on-surface">
                            Skip
                        </button>
                    )}
                </div>
            </div>

            {/* Confetti once the last candle is out */}
            {out && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                    {Array.from({ length: 48 }, (_, i) => (
                        <span
                            key={i}
                            className={`egg-bday-confetti absolute top-0 block ${CONFETTI[i % CONFETTI.length]} ${i % 3 === 0 ? "h-2.5 w-2.5 rounded-full" : "h-3 w-1.5 rounded-sm"}`}
                            style={{ left: `${(i * 61) % 100}%`, "--d": `${(i * 37) % 900}ms`, "--x": `${((i * 29) % 80) - 40}px`, "--r": `${(i * 97) % 720}deg` } as CSSProperties}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
