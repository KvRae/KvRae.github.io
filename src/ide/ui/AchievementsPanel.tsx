import { type CSSProperties, useEffect, useState } from "react";
import type { IconType } from "react-icons";
import { FiLock, FiRotateCcw, FiVolume2, FiVolumeX } from "react-icons/fi";
import { playAchievement, SFX_EVENT, setSfxMuted, sfxMuted } from "../../utils/sfx.ts";
import { MdEmojiEvents } from "react-icons/md";
import { ACHIEVEMENT_TOTAL, ACHIEVEMENTS, type AchievementGroup, type AchievementId, resetAchievements, unlockedCount, useAchievements } from "../../utils/achievements.ts";
import { Shape, ShapeIcon } from "../phone/shapes.tsx";
import type { ShapeName } from "../../utils/shapes.ts";
import { toneAt, type Tone } from "../phone/tones.ts";
import { Header } from "./ToolWindows.tsx";
import { openShareCard } from "../../utils/shareCard.ts";
import { MdShare } from "react-icons/md";

const GROUPS: AchievementGroup[] = ["Exploring", "Phone", "Terminal", "Debugger", "Editor", "Around the site"];

const when = (at: number) => new Date(at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

/** A claimed achievement: its own icon on its tonal shape, with a primary seal and a check pinned to the corner */
function ClaimedIcon({ icon, shape, tone }: { icon: IconType; shape: ShapeName; tone: Tone }) {
    return (
        <span className="ach-claimed relative shrink-0" role="img" aria-label="Claimed">
            <ShapeIcon icon={icon} shape={shape} tone={tone} size={40} />
            <span className="ach-claimed-seal absolute -bottom-1 -right-1 grid h-[18px] w-[18px] place-items-center text-on-primary">
                <Shape name="sunny" className="absolute inset-0 h-full w-full fill-primary" />
                <svg viewBox="0 0 24 24" aria-hidden className="relative h-[60%] w-[60%]">
                    <path className="ach-claimed-check" d="M5 12.5l4.3 4.3L19 7.2" pathLength={1} fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </span>
        </span>
    );
}

/** A locked achievement, kept anonymous: a dashed outline of its shape with a question mark, and a lock badge */
function LockedIcon({ shape }: { shape: ShapeName }) {
    return (
        <span className="ach-locked relative grid h-10 w-10 shrink-0 place-items-center text-ide-muted" role="img" aria-label="Locked">
            <Shape name={shape} className="ach-locked-outline absolute inset-0 h-full w-full fill-ide-hover stroke-ide-muted/60" />
            <span className="relative text-[17px] font-bold leading-none">?</span>
            <span className="absolute -bottom-1 -right-1 grid h-[18px] w-[18px] place-items-center rounded-full bg-ide-panel text-ide-muted ring-2 ring-ide-panel">
                <FiLock size={11} aria-hidden />
            </span>
        </span>
    );
}

/** The trophy tool window: progress, then every achievement as a card (locked ones show only their hint) */
export default function AchievementsPanel({ onHide }: { onHide: () => void }) {
    const unlocked = useAchievements();
    const count = unlockedCount(unlocked);
    const [confirming, setConfirming] = useState(false);
    const [muted, setMuted] = useState(sfxMuted);
    useEffect(() => {
        const sync = () => setMuted(sfxMuted());
        window.addEventListener(SFX_EVENT, sync);
        return () => window.removeEventListener(SFX_EVENT, sync);
    }, []);

    return (
        <div className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text" data-achievements-panel>
            <Header title="Achievements" onHide={onHide} />
            <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-4">
                {/* Progress */}
                <div className="ach-head relative overflow-hidden rounded-[22px] bg-surface-container-high p-3.5">
                    <div className="flex items-center gap-3">
                        <ShapeIcon icon={MdEmojiEvents} shape="sunny" tone="primary" size={46} />
                        <div className="min-w-0 flex-1">
                            <p className="text-[22px] font-bold leading-6 tabular-nums text-white" data-achievements-count>
                                {count}
                                <span className="text-[15px] font-semibold text-ide-muted">/{ACHIEVEMENT_TOTAL}</span>
                            </p>
                            <p className="text-[12.5px] text-ide-muted">{count === ACHIEVEMENT_TOTAL ? "Everything found. Respect." : count ? "easter eggs found. Keep hunting." : "easter eggs found. Start poking around."}</p>
                        </div>
                    </div>
                    <div className="mt-3 flex h-2 gap-[2px]" role="progressbar" aria-valuemin={0} aria-valuemax={ACHIEVEMENT_TOTAL} aria-valuenow={count} aria-label="Achievements found">
                        {ACHIEVEMENTS.map((a, i) => (
                            <span
                                key={a.id}
                                className={`ach-seg h-full flex-1 first:rounded-l-full last:rounded-r-full ${unlocked[a.id as AchievementId] !== undefined ? "bg-primary" : "bg-surface-container-highest"}`}
                                style={{ "--i": i } as CSSProperties}
                            />
                        ))}
                    </div>
                    {/* The share card: a progress card while hunting, the gold master edition once all are found */}
                    {count > 0 && (
                        <button
                            type="button"
                            data-share-card
                            onClick={openShareCard}
                            className={`mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-bold hover:brightness-110 ${
                                count === ACHIEVEMENT_TOTAL ? "bg-primary text-on-primary" : "bg-primary-container text-on-primary-container"
                            }`}
                        >
                            <MdShare size={16} aria-hidden /> {count === ACHIEVEMENT_TOTAL ? "Get your trophy card" : "Share your progress card"}
                        </button>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                            type="button"
                            data-sfx-toggle
                            aria-pressed={!muted}
                            onClick={() => {
                                setSfxMuted(!muted);
                                if (muted) window.setTimeout(playAchievement, 0);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ide-border px-3 py-1 text-[12.5px] text-ide-muted hover:bg-ide-hover hover:text-ide-text"
                        >
                            {muted ? <FiVolumeX size={12} aria-hidden /> : <FiVolume2 size={12} aria-hidden />} {muted ? "Sounds off" : "Sounds on"}
                        </button>
                        {confirming ? (
                            <span className="flex items-center gap-1.5">
                                <span className="text-[12.5px] text-ide-muted">Lock them all again?</span>
                                <button type="button" onClick={() => setConfirming(false)} className="rounded-full px-2.5 py-1 text-[12.5px] text-ide-text hover:bg-ide-hover">
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    data-achievements-reset-confirm
                                    onClick={() => {
                                        resetAchievements();
                                        setConfirming(false);
                                    }}
                                    className="rounded-full bg-error/15 px-2.5 py-1 text-[12.5px] font-semibold text-error hover:bg-error/25"
                                >
                                    Reset
                                </button>
                            </span>
                        ) : (
                            <button
                                type="button"
                                data-achievements-reset
                                disabled={!count}
                                onClick={() => setConfirming(true)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-ide-border px-3 py-1 text-[12.5px] text-ide-muted hover:bg-ide-hover hover:text-ide-text disabled:opacity-40 disabled:hover:bg-transparent"
                            >
                                <FiRotateCcw size={12} aria-hidden /> Reset
                            </button>
                        )}
                    </div>
                </div>

                {GROUPS.map((group) => {
                    const items = ACHIEVEMENTS.filter((a) => a.group === group);
                    const found = items.filter((a) => unlocked[a.id as AchievementId] !== undefined).length;
                    return (
                        <section key={group} className="mt-4">
                            <h3 className="mb-1.5 flex items-center px-1 text-[12px] font-semibold uppercase tracking-wide text-ide-muted">
                                {group}
                                <span className="ml-auto font-normal tabular-nums normal-case tracking-normal">
                                    {found}/{items.length}
                                </span>
                            </h3>
                            <ul className="space-y-1.5">
                                {items.map((a, i) => {
                                    const at = unlocked[a.id as AchievementId];
                                    const done = at !== undefined;
                                    return (
                                        <li
                                            key={a.id}
                                            data-achievement={a.id}
                                            data-unlocked={done ? "true" : "false"}
                                            className={`ach-card flex items-start gap-3 rounded-[18px] p-2.5 ${done ? "bg-ide-bg" : "bg-ide-bg/50"}`}
                                        >
                                            {done ? <ClaimedIcon icon={a.icon} shape={a.shape} tone={toneAt(i)} /> : <LockedIcon shape={a.shape} />}
                                            <span className="min-w-0 flex-1">
                                                <span className={`flex items-center gap-1.5 font-semibold leading-snug ${done ? "text-white" : "text-ide-muted"}`}>
                                                    {done ? a.title : "Hidden achievement"}
                                                    {done && <span className="rounded-full bg-primary-container px-1.5 py-px text-[11.5px] font-semibold text-on-primary-container">Claimed</span>}
                                                </span>
                                                <span className={`block text-[12.5px] leading-snug ${done ? "text-ide-text" : "italic text-ide-muted"}`}>{done ? a.how : `Hint: ${a.hint}`}</span>
                                                {done && <span className="mt-0.5 block text-[11.5px] text-ide-muted">{when(at)}</span>}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
