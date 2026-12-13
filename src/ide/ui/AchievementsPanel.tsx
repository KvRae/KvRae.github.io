import { type CSSProperties, useState } from "react";
import { FiLock, FiRotateCcw } from "react-icons/fi";
import { MdEmojiEvents } from "react-icons/md";
import { ACHIEVEMENT_TOTAL, ACHIEVEMENTS, type AchievementGroup, type AchievementId, resetAchievements, unlockedCount, useAchievements } from "../../utils/achievements.ts";
import { ShapeIcon } from "../phone/shapes.tsx";
import { toneAt } from "../phone/tones.ts";
import { Header } from "./ToolWindows.tsx";

const GROUPS: AchievementGroup[] = ["Exploring", "Phone", "Terminal", "Debugger", "Editor", "Around the site"];

const when = (at: number) => new Date(at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

/** The trophy tool window: progress, then every achievement as a card (locked ones show only their hint) */
export default function AchievementsPanel({ onHide }: { onHide: () => void }) {
    const unlocked = useAchievements();
    const count = unlockedCount(unlocked);
    const [confirming, setConfirming] = useState(false);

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
                    <div className="mt-3 flex justify-end">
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
                                            {done ? (
                                                <ShapeIcon icon={a.icon} shape={a.shape} tone={toneAt(i)} size={38} />
                                            ) : (
                                                <ShapeIcon icon={FiLock} shape={a.shape} tone="secondary" size={38} className="opacity-35 grayscale" />
                                            )}
                                            <span className="min-w-0 flex-1">
                                                <span className={`block font-semibold leading-snug ${done ? "text-white" : "text-ide-muted"}`}>{done ? a.title : "???"}</span>
                                                <span className={`block text-[12.5px] leading-snug ${done ? "text-ide-text" : "italic text-ide-muted"}`}>{done ? a.how : a.hint}</span>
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
