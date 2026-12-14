import { type CSSProperties, useEffect, useRef, useState } from "react";
import AchievementCelebration from "./AchievementCelebration.tsx";
import ShareCardDialog from "./ShareCardDialog.tsx";
import { SHARE_CARD_EVENT } from "../utils/shareCard.ts";
import { ShapeIcon } from "../ide/phone/shapes.tsx";
import { ACHIEVEMENT_BY_ID, ACHIEVEMENT_EVENT, ACHIEVEMENT_TOTAL, type AchievementUnlock, unlock } from "../utils/achievements.ts";
import { resumeUrl } from "../utils/content.ts";
import { playAchievement, playFanfare } from "../utils/sfx.ts";

/** How long each card stays, and how long it takes to leave */
const SHOW_MS = 3500;
const LEAVE_MS = 320;
const SPARKS = 8;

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
