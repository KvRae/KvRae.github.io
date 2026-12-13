import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { search, type SearchKind } from "../search.ts";

interface SearchEverywhereProps {
    onOpen: (fileId: string) => void;
    onClose: () => void;
}

const KIND_CLASS: Record<SearchKind, string> = {
    File: "text-syn-fn",
    Experience: "text-syn-kw",
    Project: "text-primary",
    Skill: "text-syn-str",
    Testimonial: "text-syn-prop",
    Contact: "text-syn-num",
};

export default function SearchEverywhere({ onOpen, onClose }: SearchEverywhereProps) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState(0);
    const results = search(query);
    const listRef = useRef<HTMLUListElement>(null);

    // Keep the highlighted result in view while arrowing through
    useEffect(() => {
        listRef.current?.children[selected]?.scrollIntoView({ block: "nearest" });
    }, [selected]);

    const choose = (index: number) => {
        const result = results[index];
        if (!result) return;
        onOpen(result.fileId);
        onClose();
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelected((s) => Math.min(s + 1, results.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelected((s) => Math.max(s - 1, 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            choose(selected);
        } else if (e.key === "Escape") {
            onClose();
        }
    };

    return (
        <div className="pizza-cursor fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-3 pt-[12vh]" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search Everywhere"
                className="w-full max-w-xl overflow-hidden rounded-lg border border-ide-border bg-ide-panel shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-2 border-b border-ide-border px-3 py-2.5">
                    <FiSearch className="text-ide-muted" />
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
                        onKeyDown={onKeyDown}
                        placeholder="Search files, companies, skills, projects…"
                        className="flex-1 bg-transparent text-[15px] text-ide-text outline-none placeholder:text-ide-gutter"
                        aria-label="Search"
                    />
                    <kbd className="rounded border border-ide-border px-1.5 text-[11.5px] text-ide-muted">Esc</kbd>
                </div>
                <ul ref={listRef} className="max-h-[50vh] overflow-y-auto py-1" role="listbox">
                    {results.length === 0 && <li className="px-4 py-6 text-center text-[15px] text-ide-muted">Nothing found for “{query}”</li>}
                    {results.map((r, i) => (
                        <li key={`${r.kind}-${r.title}-${i}`} role="option" aria-selected={i === selected}>
                            <button
                                onClick={() => choose(i)}
                                onMouseEnter={() => setSelected(i)}
                                className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === selected ? "bg-ide-selected" : ""}`}
                            >
                                <span className={`w-20 shrink-0 font-mono text-[11.5px] uppercase ${KIND_CLASS[r.kind]}`}>{r.kind}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[15px] text-white">{r.title}</span>
                                    <span className="block truncate text-[13px] text-ide-muted">{r.detail}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
                <div className="hidden border-t border-ide-border px-3 py-1.5 text-[12.5px] text-ide-muted sm:block">
                    ↑↓ to navigate · Enter to open · press <kbd className="font-mono">Shift</kbd> twice anytime to search
                </div>
            </div>
        </div>
    );
}
