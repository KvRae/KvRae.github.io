import { downloadResume, resumeFileName } from "../../utils/content.ts";
import { toast } from "../../utils/toast.ts";
import type { MenuEntry } from "./CodeContextMenu.tsx";
import { unlock } from "../../utils/achievements.ts";

/** Copying from the code editor: a kind reminder, a different one each time */
const COPY_NOTES = [
    "Copied! Remember to credit the source 😉",
    "Copied! Stack Overflow would be proud 😉",
    "Copied! Paste responsibly, and say where it's from 😉",
];
let copyCount = 0;
export const copyNote = () => {
    unlock("copycat");
    return COPY_NOTES[copyCount++ % COPY_NOTES.length];
};

export const copyText = (text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(
        () => toast(copyNote()),
        () => toast("The clipboard said no. Try Ctrl+C instead."),
    );
};

/** The editor's right-click menu */
export function codeMenu({ fileName, onCopy, onRun }: { fileName: string; onCopy: () => void; onRun: () => void }): MenuEntry[] {
    return [
        { label: "Copy", shortcut: "Ctrl+C", action: onCopy },
        {
            label: "Refactor",
            separator: true,
            children: [
                {
                    label: "Rename 'Karam' to 'Senior Karam'…",
                    shortcut: "Shift+F6",
                    action: () => {
                        unlock("promoted");
                        toast(`Rename preview: 'Karam' → 'Senior Karam', 1 occurrence in ${fileName}. Applying…`);
                        window.setTimeout(() => toast("Renamed 1 occurrence. Salary negotiations pending."), 2200);
                    },
                },
            ],
        },
        {
            label: "Generate",
            children: [
                {
                    label: "Résumé",
                    action: () => {
                        downloadResume();
                        toast(`Generated ${resumeFileName}. (It was already there, but it's the thought that counts.)`);
                    },
                },
            ],
        },
        { label: "Optimize imports", shortcut: "Ctrl+Alt+O", action: () => {
            unlock("decaf");
            toast("Removed 3 unused coffees ☕");
        } },
        { label: `Run '${fileName}'`, separator: true, action: onRun },
    ];
}
