import { FiCheckCircle, FiLoader, FiTerminal } from "react-icons/fi";
import { VscSourceControl } from "react-icons/vsc";
import type { IdeFile } from "../files.tsx";

const LANG_LABEL = { kotlin: "Kotlin", xml: "XML", gradle: "Gradle Kotlin DSL", markdown: "Markdown" };

interface StatusBarProps {
    file: IdeFile | null;
    selectedLine: number | null;
    status: "synced" | "building" | "success";
    bottomOpen: boolean;
    onToggleBottom: () => void;
}

export default function StatusBar({ file, selectedLine, status, bottomOpen, onToggleBottom }: StatusBarProps) {
    return (
        <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-ide-border bg-ide-toolbar px-2 text-[12.5px] text-ide-muted">
            <button onClick={onToggleBottom} data-tour="bottom-toggle" className={`inline-flex items-center gap-1 rounded px-1.5 hover:bg-ide-hover ${bottomOpen ? "text-ide-text" : ""}`}>
                <FiTerminal size={11} /> Logcat
            </button>
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
                {status === "building" ? (
                    <><FiLoader size={11} className="animate-spin" /> Gradle build running…</>
                ) : status === "success" ? (
                    <><FiCheckCircle size={11} className="text-ide-run" /> Build successful</>
                ) : (
                    <><FiCheckCircle size={11} /> Gradle sync finished</>
                )}
            </span>
            <div className="flex-1" />
            {file && (
                <>
                    <span className="hidden sm:inline">{selectedLine ? `${selectedLine}:1` : `${file.code.length} lines`}</span>
                    <span className="hidden sm:inline">{LANG_LABEL[file.lang]}</span>
                </>
            )}
            <span className="hidden md:inline">UTF-8</span>
            <span className="inline-flex items-center gap-1"><VscSourceControl size={11} /> android-site</span>
        </footer>
    );
}
