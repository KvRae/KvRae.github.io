import { useSyncExternalStore } from "react";
import { toast } from "../utils/toast.ts";
import { type Line, t } from "./tokens.ts";
import { unlock } from "../utils/achievements.ts";

/**
 * The terminal's secret `git merge`: README.md falls into a merge conflict until a side is accepted, in its
 * preview (ReadmePreview) or in its code (CodeView). Kept in memory only; a reload resolves it.
 */
let conflicted = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const MERGE_CURRENT = "Hire Karam";
export const MERGE_INCOMING = "Definitely hire Karam";
export const MERGE_BRANCH = "feature/recruiter";

export function startMergeConflict() {
    conflicted = true;
    emit();
}

export type Resolution = "current" | "incoming" | "both";

const RESOLVED: Record<Resolution, string> = {
    current: "Conflict resolved: kept HEAD. Hire Karam it is.",
    incoming: "Conflict resolved: took feature/recruiter. Definitely.",
    both: "Conflict resolved. Both were true anyway.",
};

export function resolveMergeConflict(how: Resolution) {
    if (!conflicted) return;
    conflicted = false;
    emit();
    toast(RESOLVED[how]);
    unlock("resolved");
}

const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

export const useMergeConflict = () => useSyncExternalStore(subscribe, () => conflicted, () => false);

/** How a README code line is tinted while in conflict */
export type ConflictTone = "marker-head" | "current" | "marker-mid" | "incoming" | "marker-end";

/** README.md's code with the conflict block after the tagline, and the tone of each of its lines (by index) */
export function withConflict(code: Line[]): { code: Line[]; tones: Record<number, ConflictTone>; at: number } {
    const at = Math.min(4, code.length); // after the title, a blank, the tagline and a blank
    const block: [Line, ConflictTone][] = [
        [[t.cmt("<<<<<<< HEAD")], "marker-head"],
        [[t.tag(`**${MERGE_CURRENT}**`)], "current"],
        [[t.cmt("=======")], "marker-mid"],
        [[t.tag(`**${MERGE_INCOMING}**`)], "incoming"],
        [[t.cmt(`>>>>>>> ${MERGE_BRANCH}`)], "marker-end"],
    ];
    const tones: Record<number, ConflictTone> = {};
    block.forEach(([, tone], i) => (tones[at + i] = tone));
    return { code: [...code.slice(0, at), ...block.map(([l]) => l), [], ...code.slice(at)], tones, at };
}
