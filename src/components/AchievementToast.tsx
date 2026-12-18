import { type CSSProperties, useEffect, useRef, useState } from "react";
import AchievementCelebration from "./AchievementCelebration.tsx";
import ShareCardDialog from "./ShareCardDialog.tsx";
import { openShareCard, SHARE_CARD_EVENT } from "../utils/shareCard.ts";
import { MdClose, MdEgg } from "react-icons/md";
import { ShapeIcon } from "../ide/phone/shapes.tsx";
import { ACHIEVEMENT_BY_ID, ACHIEVEMENT_EVENT, ACHIEVEMENT_TOTAL, type AchievementUnlock, unlock } from "../utils/achievements.ts";
import { resumeUrl } from "../utils/content.ts";
import { playAchievement, playFanfare } from "../utils/sfx.ts";

/** How long each card stays, and how long it takes to leave */
const SHOW_MS = 3500;
const LEAVE_MS = 320;
const SPARKS = 8;
/** After these many finds, a snackbar offers the share card once each (so nobody misses it); the last one has its celebration */
const NUDGE_AT = [3, 10, 20, 30];
const NUDGED_KEY = "kvrae-share-nudged"; // forever: the highest milestone already offered
const NUDGE_MS = 9000;

function nudgeFor(count: number) {
    let done = 0;
    try {
        done = Number(localStorage.getItem(NUDGED_KEY)) || 0;
    } catch {
        /* private mode */
    }
    const due = NUDGE_AT.filter((m) => m <= count && m > done).pop();
    if (!due) return null;
    try {
        localStorage.setItem(NUDGED_KEY, String(due));
    } catch {
        /* private mode */
    }
    return count;
}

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
    // The "share your card" snackbar: the count it was offered at
    const [nudge, setNudge] = useState<number | null>(null);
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
            } else if (queued.current <= 1 && current.count < ACHIEVEMENT_TOTAL) {
                const at = nudgeFor(current.count);
                if (at) setNudge(at);
            }
            setQueue((q) => q.slice(1));
        }, SHOW_MS + LEAVE_MS);
        return () => {
            window.clearTimeout(leave);
            window.clearTimeout(next);
        };
    }, [current]);

    useEffect(() => {
        if (nudge === null) return;
        const id = window.setTimeout(() => setNudge(null), NUDGE_MS);
        return () => window.clearTimeout(id);
    }, [nudge]);

    useEffect(() => {
        if (celebrate) playFanfare();
    }, [celebrate]);

    // Dev only: ?celebrate plays the all-found screen without unlocking anything (never on the live site, where it would
    // hand out trophy cards for free)
    useEffect(() => {
        if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("celebrate")) setCelebrate(true);
    }, []);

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
            {nudge !== null && !current && !sharing && !celebrate && (
                <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[88] flex justify-center px-4 lg:bottom-10">
                    <div role="status" data-share-nudge className="ach-toast pointer-events-auto flex max-w-[min(30rem,100%)] items-center gap-3 rounded-[20px] bg-inverse-surface py-2 pl-3 pr-2 font-sans text-inverse-on-surface shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
                        <ShapeIcon icon={MdEgg} shape="cookie9" tone="primary" size={40} />
                        <span className="min-w-0 flex-1 text-[14px] leading-5">
                            <span className="font-bold">{nudge}/{ACHIEVEMENT_TOTAL} found.</span> Share your progress as a card, and find all {ACHIEVEMENT_TOTAL} for the gold edition.
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setNudge(null);
                                openShareCard();
                            }}
                            className="shrink-0 rounded-full px-3 py-2 text-[14px] font-bold text-inverse-primary hover:bg-inverse-primary/10"
                        >
                            Create card
                        </button>
                        <button type="button" onClick={() => setNudge(null)} aria-label="Dismiss" className="shrink-0 rounded-full p-1.5 opacity-80 hover:bg-inverse-on-surface/10">
                            <MdClose size={18} />
                        </button>
                    </div>
                </div>
            )}
            {celebrate && (
                <AchievementCelebration
                    onClose={() => setCelebrate(false)}
                    onContact={() => { setCelebrate(false); onContact(); }}
                    onShare={() => { setCelebrate(false); setSharing(true); }}
                />
            )}
            {sharing && <ShareCardDialog onClose={() => setSharing(false)} />}
        </>
    );
}
