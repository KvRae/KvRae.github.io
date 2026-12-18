import { type CSSProperties, useEffect, useRef } from "react";
import slice from "../assets/cursors/slice.svg";
import { CatHead } from "../ide/ui/AppEasterEggs.tsx";
import { MdAutoAwesome, MdClose, MdEmojiEvents, MdOutlineMail } from "react-icons/md";
import { Shape } from "../ide/phone/shapes.tsx";
import { toneAt } from "../ide/phone/tones.ts";
import { ACHIEVEMENT_TOTAL, ACHIEVEMENTS, useAchievements } from "../utils/achievements.ts";

const CONFETTI = 56;
const CONFETTI_TONES = ["bg-primary", "bg-secondary", "bg-tertiary", "bg-primary-container", "bg-on-primary-container", "bg-tertiary-container"];
const TONE_BG = { primary: "fill-primary-container", secondary: "fill-secondary-container", tertiary: "fill-tertiary-container" } as const;
const TONE_INK = { primary: "text-on-primary-container", secondary: "text-on-secondary-container", tertiary: "text-on-tertiary-container" } as const;

/** Cats and pizza slices in the rain */
const DROPS = 34;

/**
 * It rains cats and pizza: drops spread across the whole width, each with its own size, speed, spin and sway, falling a
 * few times over (a downpour for about 8 s that thins out and stops). Behind the content, so the buttons stay readable.
 */
function CatPizzaRain() {
    return (
        <div className="ach-rain-layer absolute inset-0">
            {Array.from({ length: DROPS }, (_, i) => {
                const seed = (i * 7919) % 997;
                const cat = i % 2 === 0;
                const size = 34 + (seed % 26);
                return (
                    <span
                        key={i}
                        className="ach-rain absolute top-0"
                        style={{
                            left: `${((i * 61) % 100) - 2}%`,
                            "--dur": `${2.4 + (seed % 17) / 10}s`,
                            "--d": `${0.5 + ((seed * 3) % 40) / 10}s`,
                            "--r": `${(seed % 2 ? 1 : -1) * (120 + (seed % 300))}deg`,
                            "--sway": `${(seed % 2 ? 1 : -1) * (12 + (seed % 30))}px`,
                        } as CSSProperties}
                    >
                        <span className="ach-rain-spin block">
                            {cat ? <CatHead size={size + 6} /> : <img src={slice} alt="" width={size} height={size} draggable={false} />}
                        </span>
                    </span>
                );
            })}
        </div>
    );
}

const duration = (ms: number) => {
    const min = Math.max(1, Math.round(ms / 60000));
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
    return `${Math.round(h / 24)} days`;
};

/**
 * Every easter egg found: a full-screen moment. A sunburst turns behind a trophy that springs in with shockwave rings,
 * the count runs up to 40/40, every achievement's icon pops into place as a finished collection, confetti bursts from
 * both corners, it rains cats and pizza, and the trophy card
 * (ShareCardDialog) is the main action. CSS `ach-fx-*` in index.css; the count is
 * written to the DOM per frame. Reduced motion: everything simply shows.
 */
export default function AchievementCelebration({ onClose, onShare, onContact }: { onClose: () => void; onShare: () => void; onContact: () => void }) {
    const unlocked = useAchievements();
    const count = useRef<HTMLSpanElement>(null);
    const share = useRef<HTMLButtonElement>(null);
    const times = Object.values(unlocked).filter((t): t is number => typeof t === "number");
    const first = times.length ? Math.min(...times) : 0;
    const last = times.length ? Math.max(...times) : 0;

    useEffect(() => {
        share.current?.focus({ preventScroll: true });
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    // 0 → 40, easing out, after the trophy has landed
    useEffect(() => {
        const el = count.current;
        if (!el) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            el.textContent = String(ACHIEVEMENT_TOTAL);
            return;
        }
        let frame = 0;
        const start = performance.now() + 750;
        const tick = (now: number) => {
            const t = Math.min(Math.max((now - start) / 1000, 0), 1);
            el.textContent = String(Math.round(ACHIEVEMENT_TOTAL * (1 - Math.pow(1 - t, 3))));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <div className="ach-fx fixed inset-0 z-[89] overflow-y-auto font-sans text-on-surface" data-achievement-celebration onClick={onClose}>
            {/* Backdrop: a turning sunburst and a glow in the primary colour */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
                <div className="ach-fx-scrim absolute inset-0 bg-surface-container-lowest/95 backdrop-blur-md" />
                <Shape name="flower" className="ach-fx-float absolute -left-16 top-[12%] h-48 w-48 fill-tertiary-container/50" />
                <Shape name="cookie4" className="ach-fx-float absolute -right-12 top-[58%] h-40 w-40 fill-secondary-container/50" style={{ animationDelay: "-3s" }} />
                <Shape name="sunny" className="ach-fx-float absolute bottom-[-4rem] left-[18%] h-36 w-36 fill-primary-container/40" style={{ animationDelay: "-6s" }} />
                <CatPizzaRain />
                {/* Confetti bursting up from both bottom corners, then falling */}
                {Array.from({ length: CONFETTI }, (_, i) => {
                    const left = i % 2 === 0;
                    return (
                        <span
                            key={i}
                            className={`ach-fx-confetti ${CONFETTI_TONES[i % CONFETTI_TONES.length]} ${i % 3 === 0 ? "rounded-full" : "rounded-[2px]"}`}
                            style={{
                                [left ? "left" : "right"]: "-10px",
                                "--x": `${(left ? 1 : -1) * (18 + ((i * 37) % 52))}vw`,
                                "--y": `${-(48 + ((i * 53) % 40))}vh`,
                                "--r": `${(i * 97) % 900}deg`,
                                "--d": `${0.15 + (i % 8) * 0.05}s`,
                            } as CSSProperties}
                        />
                    );
                })}
            </div>

            <div className="relative z-[1] flex min-h-full flex-col items-center justify-center overflow-hidden px-5 py-8 text-center short:py-5">
                <div role="dialog" aria-modal="true" aria-labelledby="ach-fx-title" aria-describedby="ach-fx-text" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-2xl flex-col items-center">
                    <button type="button" onClick={onClose} aria-label="Close" className="ach-fx-rise fixed right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface" style={{ "--t": "1.8s" } as CSSProperties}>
                        <MdClose size={22} />
                    </button>

                    {/* The trophy: springs in on a cookie, shockwave rings, a slowly turning sunny halo */}
                    <div className="relative grid h-32 w-32 place-items-center sm:h-36 sm:w-36 short:h-24 short:w-24 sm:short:h-28 sm:short:w-28" aria-hidden>
                        {/* The sunburst and glow are anchored on the trophy (the wrapper above clips them to the screen) */}
                        <div className="ach-fx-rays pointer-events-none absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax]" />
                        <div className="ach-fx-glow pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] rounded-full" />
                        {[0, 1, 2].map((i) => (
                            <span key={i} className="ach-fx-ring absolute inset-0 rounded-full border-2 border-primary" style={{ "--i": i } as CSSProperties} />
                        ))}
                        <Shape name="sunny" className="ach-fx-halo absolute inset-[-14%] h-[128%] w-[128%] fill-primary-container" />
                        <span className="ach-fx-trophy relative grid h-full w-full place-items-center text-on-primary">
                            <Shape name="cookie9" className="absolute inset-0 h-full w-full fill-primary" />
                            <MdEmojiEvents className="relative h-[52%] w-[52%]" />
                        </span>
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <span key={i} className="ach-fx-spark" style={{ "--a": `${i * 60 + 20}deg`, "--i": i } as CSSProperties} />
                        ))}
                    </div>

                    <p className="ach-fx-rise mt-5 text-[13px] font-bold uppercase short:mt-3 tracking-[0.22em] text-primary" style={{ "--t": "0.55s" } as CSSProperties}>
                        Achievement unlocked
                    </p>
                    <p className="ach-fx-rise mt-1 font-extrabold leading-none tracking-[-0.04em]" style={{ "--t": "0.65s" } as CSSProperties} aria-label={`${ACHIEVEMENT_TOTAL} of ${ACHIEVEMENT_TOTAL}`}>
                        <span ref={count} className="text-[72px] tabular-nums sm:text-[88px] short:text-[60px] sm:short:text-[72px]">0</span>
                        <span className="text-[36px] text-primary sm:text-[44px] short:text-[30px] sm:short:text-[36px]">/{ACHIEVEMENT_TOTAL}</span>
                    </p>
                    <h2 id="ach-fx-title" className="ach-fx-rise mt-1 text-[28px] font-bold leading-9 tracking-tight sm:text-[36px] sm:leading-[44px] short:text-[26px] short:leading-8 sm:short:text-[30px]" style={{ "--t": "1.05s" } as CSSProperties}>
                        <span className="ov-grad ov-grad-now">Easter egg master</span>
                    </h2>
                    <p id="ach-fx-text" className="ach-fx-rise mt-2 max-w-md text-[15px] leading-6 text-on-surface-variant" style={{ "--t": "1.2s" } as CSSProperties}>
                        You found every single one of the {ACHIEVEMENT_TOTAL} hidden easter eggs. That kind of curiosity is exactly what I look for in a teammate.
                    </p>

                    {/* The finished collection: every achievement's icon pops into its place */}
                    <ul className="mt-5 grid grid-cols-8 gap-1.5 sm:grid-cols-10 sm:gap-2 short:mt-3 short:grid-cols-10 short:gap-1 sm:short:gap-1.5" aria-label="All achievements">
                        {ACHIEVEMENTS.map((a, i) => {
                            const tone = toneAt(i);
                            const Icon = a.icon;
                            return (
                                <li key={a.id} title={a.title} className="ach-fx-pop relative grid h-9 w-9 place-items-center sm:h-10 sm:w-10 short:h-7 short:w-7 sm:short:h-8 sm:short:w-8" style={{ "--i": i } as CSSProperties}>
                                    <Shape name={a.shape} className={`absolute inset-0 h-full w-full ${TONE_BG[tone]}`} />
                                    <Icon className={`relative h-[48%] w-[48%] ${TONE_INK[tone]}`} aria-hidden />
                                    <span className="sr-only">{a.title}</span>
                                </li>
                            );
                        })}
                    </ul>

                    {times.length > 0 && (
                        <p className="ach-fx-rise mt-4 text-sm text-on-surface-variant short:mt-2" style={{ "--t": "2.4s" } as CSSProperties}>
                            Completed {new Date(last).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })} · found in{" "}
                            <span className="font-bold text-on-surface">{duration(last - first)}</span>
                        </p>
                    )}

                    <div className="ach-fx-rise mt-5 short:mt-3 flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row" style={{ "--t": "2.55s" } as CSSProperties}>
                        <button
                            ref={share}
                            type="button"
                            onClick={onShare}
                            className="ov-press ach-fx-cta inline-flex h-14 short:h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-[16px] font-bold text-on-primary shadow-lg sm:w-auto"
                        >
                            <MdAutoAwesome size={20} aria-hidden /> Create my trophy card
                        </button>
                        <button type="button" onClick={onContact} className="ov-press inline-flex h-14 short:h-12 w-full items-center justify-center gap-2 rounded-full bg-primary-container px-6 text-[15px] font-semibold text-on-primary-container sm:w-auto">
                            <MdOutlineMail size={18} aria-hidden /> Get in touch
                        </button>
                    </div>
                    <p className="ach-fx-rise mt-3 text-[13px] text-on-surface-variant" style={{ "--t": "2.7s" } as CSSProperties}>
                        An image to post in the comments of my LinkedIn post. Show off a little, you earned it.
                    </p>
                </div>
            </div>
        </div>
    );
}
