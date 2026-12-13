import { type FormEvent, useEffect, useRef, useState } from "react";
import { unlock } from "../../utils/achievements.ts";

/** Rubber duck debugging: explain the bug to the duck, the duck quacks, you find the bug yourself. */

type Line = { who: "you" | "duck" | "done"; text: string };

const STORAGE_KEY = "kvrae-duck";
const QUACKS = ["Quack.", "Quack quack?", "Quack!", "…quack.", "Quack. Quack."];
const NUDGES = [
    "Quack? (Tell the duck more: what did you expect, and what happened instead?)",
    "Quack. (The duck needs a whole sentence. Start from the beginning.)",
];

const readSolved = () => {
    try {
        return Number(localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
        return 0;
    }
};

// Kept outside the component so the conversation survives switching between the idle and debug layouts
let transcript: Line[] = [];

/** An original rubber duck, flat like the IDE icons, coloured with the theme tokens */
export function DuckIcon({ size = 56 }: { size?: number }) {
    return (
        <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
            {/* water */}
            <path d="M2 56q5-3 10 0t10 0 10 0 10 0 10 0 10 0" className="fill-none stroke-ide-border" strokeWidth="2" strokeLinecap="round" />
            {/* body, tail up on the right */}
            <path d="M12 40c0-8 8-10 16-7s16 1 22-5c3-3 7-1 6 4-1 14-10 21-23 21S12 48 12 40z" className="fill-primary" />
            {/* wing */}
            <path d="M30 39c5-6 13-6 17-1-3 6-12 8-17 1z" className="fill-on-primary-container stroke-syn-ann" strokeWidth="1.5" strokeLinejoin="round" />
            {/* head */}
            <circle cx="23" cy="22" r="11" className="fill-primary" />
            {/* beak */}
            <path d="M13 21l-9 3 9 4z" className="fill-syn-kw" />
            {/* eye with a highlight, cheek */}
            <circle cx="20" cy="19" r="2.4" className="fill-ide-bg" />
            <circle cx="20.8" cy="18.2" r="0.8" className="fill-white" />
            <circle cx="26" cy="26" r="2.2" className="fill-syn-kw" opacity="0.35" />
        </svg>
    );
}

export default function RubberDuck() {
    const [lines, setLines] = useState<Line[]>(transcript);
    const [text, setText] = useState("");
    const [listening, setListening] = useState(false);
    const [solved, setSolved] = useState(readSolved);
    const logRef = useRef<HTMLDivElement>(null);
    const timers = useRef<number[]>([]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    useEffect(() => {
        transcript = lines.slice(-30);
        logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
    }, [lines]);

    const add = (line: Line) => setLines((prev) => [...prev, line]);
    const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const value = text.trim();
        if (!value || listening) return;
        setText("");
        add({ who: "you", text: value });
        setListening(true);
        const detailed = value.split(/\s+/).length >= 4;
        later(1100, () => {
            setListening(false);
            add({ who: "duck", text: detailed ? QUACKS[Math.floor(Math.random() * QUACKS.length)] : NUDGES[Math.floor(Math.random() * NUDGES.length)] });
            if (!detailed) return;
            later(800, () => {
                const next = readSolved() + 1;
                try {
                    localStorage.setItem(STORAGE_KEY, String(next));
                } catch {
                    /* private mode: the counter just won't stick */
                }
                setSolved(next);
                unlock("duck-talk");
                add({ who: "done", text: "✓ Bug understood. You solved it yourself while explaining. Classic." });
            });
        });
    };

    return (
        <div className="flex h-full min-h-0 gap-3 p-2">
            <div className="flex shrink-0 flex-col items-center gap-1 pt-1">
                <div className="relative">
                    <div className={listening ? "egg-duck-listen" : "egg-duck-float"}>
                        <DuckIcon size={56} />
                    </div>
                    {listening && (
                        <span className="egg-duck-bubble absolute -right-3 -top-2 rounded-md border border-ide-border bg-ide-panel px-1.5 font-mono text-[12px] leading-[1.5] text-ide-text">
                            …
                        </span>
                    )}
                </div>
                <span className="text-center text-[11.5px] leading-tight text-ide-muted" title="Kept in this browser">
                    {solved} {solved === 1 ? "bug" : "bugs"} solved
                </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div ref={logRef} className="min-h-0 flex-1 overflow-auto font-mono text-[13px] leading-[1.6]" aria-live="polite">
                    {lines.length === 0 ? (
                        <p className="font-sans text-ide-muted">Rubber duck debugging: explain your bug out loud, line by line. The duck listens. Somewhere halfway, you'll spot it.</p>
                    ) : (
                        lines.map((l, i) => (
                            <p key={i} className={`whitespace-pre-wrap break-words ${l.who === "you" ? "text-ide-text" : l.who === "duck" ? "egg-duck-say text-primary" : "egg-duck-say text-ide-run"}`}>
                                <span className="text-ide-gutter">{l.who === "you" ? "you> " : l.who === "duck" ? "duck> " : ""}</span>
                                {l.text}
                            </p>
                        ))
                    )}
                </div>
                <form onSubmit={submit} className="flex shrink-0 gap-1.5">
                    <input
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Explain your bug to the duck…"
                        aria-label="Explain your bug to the duck"
                        className="min-w-0 flex-1 rounded border border-ide-border bg-ide-panel px-2 py-1 text-[13px] text-ide-text placeholder:text-ide-gutter focus:border-primary focus:outline-none"
                        spellCheck={false}
                        autoComplete="off"
                    />
                    <button type="submit" disabled={listening || !text.trim()} className="rounded border border-ide-border px-3 py-1 text-[13px] text-ide-text hover:bg-ide-hover disabled:opacity-40 disabled:hover:bg-transparent">
                        Explain
                    </button>
                </form>
            </div>
        </div>
    );
}
