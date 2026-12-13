import { FiAlertTriangle } from "react-icons/fi";
import { type Resolution, resolveMergeConflict } from "../mergeConflict.ts";
import { unlock } from "../../utils/achievements.ts";

/** IDE-style warnings count in the editor's top-right corner; each click jumps to the next warning */
export function WarningsBadge({ count, onNext }: { count: number; onNext: () => void }) {
    return (
        <button
            type="button"
            onClick={() => {
                unlock("warnings");
                onNext();
            }}
            className="egg-ed-badge absolute right-5 top-1.5 z-10 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-sans text-[12px] hover:bg-ide-hover"
            title="Next warning"
            aria-label={`${count} warning${count === 1 ? "" : "s"}: go to the next one`}
        >
            <FiAlertTriangle size={12} aria-hidden />
            {count}
        </button>
    );
}

const LENS: { how: Resolution; label: string }[] = [
    { how: "current", label: "Accept current change" },
    { how: "incoming", label: "Accept incoming change" },
    { how: "both", label: "Accept both" },
];

/** The actions above a conflict, like an editor's merge lens; also used by README's preview */
export function ConflictActions({ className = "" }: { className?: string }) {
    return (
        <span className={`inline-flex flex-wrap items-center gap-x-1 ${className}`}>
            {LENS.map(({ how, label }, i) => (
                <span key={how} className="inline-flex items-center gap-1">
                    {i > 0 && <span className="text-ide-gutter" aria-hidden>|</span>}
                    <button type="button" onClick={(e) => { e.stopPropagation(); resolveMergeConflict(how); }} className="rounded px-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text">
                        {label}
                    </button>
                </span>
            ))}
        </span>
    );
}
