import { useRef, useState } from "react";
import { useExpressiveScrollbar } from "../../utils/expressiveScrollbar.ts";
import { FiChevronDown, FiChevronRight, FiMinus } from "react-icons/fi";
import { buildTree, FILES, type TreeFolder } from "../files.tsx";
import FileIcon from "./FileIcon.tsx";

const tree = buildTree(FILES);

/** Folder colours by role, like an icon theme: sources purple, resources pink, manifests orange, scripts teal */
const FOLDER_TINT: Record<string, string> = {
    "kotlin+java": "#a78bfa",
    res: "#f472b6",
    values: "#f9a8d4",
    manifests: "#fb923c",
    "Gradle Scripts": "#2dd4bf",
    app: "#F4CE14",
};

function FolderIcon({ name, package: pkg, open }: { name: string; package: boolean; open: boolean }) {
    // Packages: a little box, tinted gold for the app's own packages
    if (pkg) {
        const tint = name.endsWith(".personal") ? "#F4CE14" : name.endsWith(".client") ? "#60a5fa" : "#8c8f94";
        return (
            <svg viewBox="0 0 16 16" className="file-icon h-3.5 w-3.5 shrink-0" aria-hidden>
                <path d="M8 1.5 14 4.6v6.8L8 14.5 2 11.4V4.6z" fill={tint} fillOpacity="0.22" stroke={tint} strokeWidth="1.2" strokeLinejoin="round" />
                <path d="M2.3 4.8 8 7.7l5.7-2.9M8 7.7v6.5" fill="none" stroke={tint} strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
        );
    }
    const tint = FOLDER_TINT[name] ?? "#a3a3a3";
    return (
        <svg viewBox="0 0 16 16" className="file-icon h-3.5 w-3.5 shrink-0" aria-hidden>
            <path d="M1.5 3.5A1.5 1.5 0 0 1 3 2h3.2l1.5 1.6H13A1.5 1.5 0 0 1 14.5 5.1v7.4A1.5 1.5 0 0 1 13 14H3a1.5 1.5 0 0 1-1.5-1.5z" fill={tint} fillOpacity={open ? 0.3 : 0.85} stroke={tint} strokeWidth="1.1" />
            {open && <path d="M1.9 13.4 3.5 7.6A1.2 1.2 0 0 1 4.7 6.7h9.6a.7.7 0 0 1 .7.9l-1.5 5.6a1.2 1.2 0 0 1-1.2.8H3z" fill={tint} />}
        </svg>
    );
}

interface ProjectTreeProps {
    activeId: string;
    onOpen: (fileId: string) => void;
}

function Folder({ folder, depth, activeId, onOpen }: { folder: TreeFolder; depth: number } & ProjectTreeProps) {
    const [open, setOpen] = useState(true);
    const pad = { paddingLeft: `${depth * 14 + 8}px` };
    // Package folders ("dev.kvrae.portfolio") get the lighter package look
    const isPackage = folder.name.includes(".");

    return (
        <li>
            <button
                onClick={() => setOpen((o) => !o)}
                className="group flex w-full items-center gap-1.5 py-[3px] pr-2 text-left hover:bg-ide-hover"
                style={pad}
                aria-expanded={open}
            >
                {open ? <FiChevronDown className="shrink-0 text-ide-muted" size={12} /> : <FiChevronRight className="shrink-0 text-ide-muted" size={12} />}
                <FolderIcon name={folder.name} package={isPackage} open={open} />
                <span className="truncate">{folder.name}</span>
            </button>
            {open && (
                <ul>
                    {folder.folders.map((child) => (
                        <Folder key={child.path} folder={child} depth={depth + 1} activeId={activeId} onOpen={onOpen} />
                    ))}
                    {folder.files.map((file) => (
                        <li key={file.id}>
                            <button
                                onClick={() => onOpen(file.id)}
                                className={`group flex w-full items-center gap-1.5 py-[3px] pr-2 text-left ${
                                    file.id === activeId ? "bg-ide-selected text-white" : "hover:bg-ide-hover"
                                }`}
                                style={{ paddingLeft: `${(depth + 1) * 14 + 20}px` }}
                                title={`${file.name}: ${file.label}`}
                            >
                                <FileIcon lang={file.lang} appIcon={file.appIcon} />
                                <span className="shrink-0">{file.name}</span>
                                <span className={`truncate text-[12.5px] ${file.id === activeId ? "text-white/70" : "text-ide-gutter"}`}>{file.label}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}

export default function ProjectTree({ activeId, onOpen, onHide }: ProjectTreeProps & { onHide?: () => void }) {
    const treeRef = useRef<HTMLUListElement>(null);
    // M3 Expressive scrollbar (no bubble: the tree is short enough to read while scrolling)
    useExpressiveScrollbar(treeRef, { tone: "gold" });
    return (
        <div data-tour="tree" className="flex h-full flex-col bg-ide-panel text-[14px] text-ide-text">
            <div className="flex h-10 shrink-0 items-center px-3 text-[13px] font-semibold">
                Android <FiChevronDown className="ml-1 text-ide-muted" size={12} />
                <span className="flex-1" />
                {onHide && (
                    <button type="button" onClick={onHide} className="rounded p-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label="Hide Project" title="Hide">
                        <FiMinus size={13} />
                    </button>
                )}
            </div>
            <ul ref={treeRef} className="flex-1 overflow-y-auto pb-4">
                <Folder folder={tree} depth={0} activeId={activeId} onOpen={onOpen} />
            </ul>
        </div>
    );
}
