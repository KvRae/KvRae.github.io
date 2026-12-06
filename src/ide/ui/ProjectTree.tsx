import { useState } from "react";
import { FiChevronDown, FiChevronRight, FiFolder, FiMinus } from "react-icons/fi";
import { buildTree, FILES, type TreeFolder } from "../files.tsx";
import FileIcon from "./FileIcon.tsx";

const tree = buildTree(FILES);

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
                className="flex w-full items-center gap-1.5 py-[3px] pr-2 text-left hover:bg-ide-hover"
                style={pad}
                aria-expanded={open}
            >
                {open ? <FiChevronDown className="shrink-0 text-ide-muted" size={12} /> : <FiChevronRight className="shrink-0 text-ide-muted" size={12} />}
                <FiFolder className={`shrink-0 ${isPackage ? "text-[#8c8f94]" : "text-[#a3a3a3]"}`} size={14} />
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
                                className={`flex w-full items-center gap-1.5 py-[3px] pr-2 text-left ${
                                    file.id === activeId ? "bg-ide-selected text-white" : "hover:bg-ide-hover"
                                }`}
                                style={{ paddingLeft: `${(depth + 1) * 14 + 20}px` }}
                                title={`${file.name}: ${file.label}`}
                            >
                                <FileIcon lang={file.lang} />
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
            <ul className="flex-1 overflow-y-auto pb-4">
                <Folder folder={tree} depth={0} activeId={activeId} onOpen={onOpen} />
            </ul>
        </div>
    );
}
