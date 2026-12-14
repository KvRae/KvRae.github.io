import { type CSSProperties, useEffect, useRef, useState } from "react";
import { MdClose, MdEmojiEvents, MdOutlineMail, MdShare } from "react-icons/md";
import ShareCardDialog from "./ShareCardDialog.tsx";
import { SHARE_CARD_EVENT } from "../utils/shareCard.ts";
import { Shape, ShapeIcon } from "../ide/phone/shapes.tsx";
import { ACHIEVEMENT_BY_ID, ACHIEVEMENT_EVENT, ACHIEVEMENT_TOTAL, type AchievementUnlock, unlock } from "../utils/achievements.ts";
import { resumeUrl } from "../utils/content.ts";
import { playAchievement, playFanfare } from "../utils/sfx.ts";

/** How long each card stays, and how long it takes to leave */
const SHOW_MS = 3500;
const LEAVE_MS = 320;
const SPARKS = 8;
const CONFETTI = 36;

/**
 * Announces each unlock (utils/achievements.ts) with an M3 Expressive card at the top centre and a chime (utils/sfx.ts): the achievement's
 * icon on its shape, a short sparkle, the title and the count. Several unlocks queue up and show one after another.
 * Unlocking the last one plays a one-off celebration afterwards.
 */
export default function AchievementToast({ onContact }: { onContact: () => void }) {
    const [queue, setQueue] = useState<AchievementUnlock[]>([]);
    const [leaving, setLeaving] = useState(false);
    const [celebrate, setCelebrate] = useState(false);
    const [sharing, setSharing] = useState(false);
    const pendingCelebration = useRef(false);

    useEffect(() => {
        const onUnlock = (e: Event) => {
            const detail = (e as CustomEvent<AchievementUnlock>).detail;
            if (detail.complete) pendingCelebration.current = true;
            setQueue((q) => [...q, detail]);
        };
        const onShare = () => setSharing(true);
        window.addEventListener(ACHIEVEMENT_EVENT, onUnlock);
        window.addEventListener(SHARE_CARD_EVENT, onShare);
        return () => {
            window.removeEventListener(ACHIEVEMENT_EVENT, onUnlock);
            window.removeEventListener(SHARE_CARD_EVENT, onShare);
        };
    }, []);

    // The résumé's download links (toolbar, Profile, README, phone) all count
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[download]") : null;
            if (link && link.getAttribute("href") === resumeUrl) unlock("for-the-files");
        };
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, []);

    const current = queue[0];
    const queued = useRef(0);
    useEffect(() => {
        queued.current = queue.length;
    }, [queue]);
    useEffect(() => {
        if (!current) return;
        playAchievement();
        const leave = window.setTimeout(() => setLeaving(true), SHOW_MS);
        const next = window.setTimeout(() => {
            setLeaving(false);
            // The last card has gone: the celebration, if everything is found
            if (queued.current <= 1 && pendingCelebration.current) {
                pendingCelebration.current = false;
                setCelebrate(true);
            }
            setQueue((q) => q.slice(1));
        }, SHOW_MS + LEAVE_MS);
        return () => {
            window.clearTimeout(leave);
            window.clearTimeout(next);
        };
    }, [current]);

    useEffect(() => {
        if (celebrate) playFanfare();
    }, [celebrate]);

    const a = current && ACHIEVEMENT_BY_ID[current.id];
    return (
        <>
            {a && current && (
                <div className="pointer-events-none fixed inset-x-0 top-14 z-[88] flex justify-center px-4">
                    <div
                        key={`${current.id}-${current.count}`}
                        role="status"
                        aria-label={`Achievement unlocked: ${a.title} (${current.count}/${ACHIEVEMENT_TOTAL})`}
                        data-achievement-toast={current.id}
                        className={`ach-toast relative flex max-w-[min(26rem,100%)] items-center gap-3.5 rounded-[28px] bg-surface-container-high py-3 pl-3 pr-5 font-sans text-on-surface shadow-[0_10px_30px_rgba(0,0,0,0.45)] ${leaving ? "ach-toast-leave" : ""}`}
                    >
                        <span className="relative shrink-0">
                            <span className="ach-toast-badge block">
                                <ShapeIcon icon={a.icon} shape={a.shape} tone="primary" size={52} />
                            </span>
                            <span className="pointer-events-none absolute inset-0" aria-hidden>
                                {Array.from({ length: SPARKS }, (_, i) => (
                                    <span key={i} className="ach-spark" style={{ "--a": `${(360 / SPARKS) * i}deg`, "--i": i } as CSSProperties} />
                                ))}
                            </span>
                        </span>
                        <span className="min-w-0">
                            <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">Achievement unlocked</span>
                            <span className="block truncate text-[16px] font-bold leading-snug">{a.title}</span>
                        </span>
                        <span className="ml-1 shrink-0 rounded-full bg-primary-container px-2.5 py-1 text-[12.5px] font-bold tabular-nums text-on-primary-container">
                            {current.count}/{ACHIEVEMENT_TOTAL}
                        </span>
                    </div>
                </div>
            )}
            {celebrate && (
                <Celebration
                    onClose={() => setCelebrate(false)}
                    onContact={() => { setCelebrate(false); onContact(); }}
                    onShare={() => { setCelebrate(false); setSharing(true); }}
                />
            )}
            {sharing && <ShareCardDialog onClose={() => setSharing(false)} />}
        </>
    );
}

const CONFETTI_TONES = ["bg-primary", "bg-secondary", "bg-tertiary", "bg-primary-container", "bg-on-primary-container", "bg-tertiary-container"];

/** Everything found: confetti and a card */
function Celebration({ onClose, onContact, onShare }: { onClose: () => void; onContact: () => void; onShare: () => void }) {
    const button = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        button.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    return (
        <div className="ach-celebrate fixed inset-0 z-[89] grid place-items-center bg-black/55 p-4 font-sans" data-achievement-celebration onClick={onClose}>
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                {Array.from({ length: CONFETTI }, (_, i) => (
                    <span
                        key={i}
                        className={`ach-confetti ${CONFETTI_TONES[i % CONFETTI_TONES.length]} ${i % 3 === 0 ? "rounded-full" : "rounded-[2px]"}`}
                        style={{ left: `${(i * 37) % 100}%`, "--d": `${(i % 7) * 0.18}s`, "--x": `${((i * 53) % 120) - 60}px`, "--r": `${(i * 97) % 720}deg` } as CSSProperties}
                    />
                ))}
            </div>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="ach-celebrate-title"
                onClick={(e) => e.stopPropagation()}
                className="ach-celebrate-card relative w-full max-w-sm overflow-hidden rounded-[32px] bg-surface-container-high px-6 pb-6 pt-8 text-center text-on-surface shadow-2xl"
            >
                <Shape name="sunny" className="ach-celebrate-sun pointer-events-none absolute -right-14 -top-14 h-44 w-44 fill-primary-container/60" />
                <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-full p-2 text-on-surface-variant hover:bg-surface-container-highest">
                    <MdClose size={18} />
                </button>
                <span className="relative mx-auto block w-fit">
                    <ShapeIcon icon={MdEmojiEvents} shape="cookie9" tone="primary" size={88} />
                </span>
                <p className="relative mt-3 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-primary">
                    {ACHIEVEMENT_TOTAL}/{ACHIEVEMENT_TOTAL} easter eggs
                </p>
                <h2 id="ach-celebrate-title" className="relative mt-1 text-[26px] font-bold leading-8 tracking-tight">
                    You found everything. Hire this person.
                </h2>
                <p className="relative mt-2 text-[14px] text-on-surface-variant">Every last one. That kind of curiosity is exactly what I look for in a teammate, too.</p>
                <div className="relative mt-5 flex flex-wrap justify-center gap-2">
                    <button ref={button} type="button" onClick={onShare} className="ov-press inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[14px] font-bold text-on-primary">
                        <MdShare size={17} aria-hidden /> Get your trophy card
                    </button>
                    <button type="button" onClick={onContact} className="ov-press inline-flex items-center gap-2 rounded-full bg-primary-container px-5 py-2.5 text-[14px] font-bold text-on-primary-container">
                        <MdOutlineMail size={17} aria-hidden /> Get in touch
                    </button>
                </div>
            </div>
        </div>
    );
}
