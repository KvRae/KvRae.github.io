import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiMousePointer, FiX } from "react-icons/fi";

export type Reveal = "phone" | "menu";

interface Tip {
    title: string;
    body: string;
    /** data-tour targets, first visible one wins (e.g. the tree on desktop, its menu button on phones) */
    targets?: string[];
    /** Short call to action, per target (the hint must match what is actually highlighted) */
    hints?: Record<string, string>;
    /** The target isn't on screen yet: "phone" when it only exists on a phone screen (README is a document, Code
     *  mode hides the phone), "menu" when phones keep it in the ☰ drawer. The tour asks the app to bring it up. */
    reveal?: Reveal;
    /** Clicking the target opens something on top (search): end the tour instead of moving on */
    closeOnTargetClick?: boolean;
}

const TIPS: Tip[] = [
    {
        title: "Every section is a file",
        body: "My profile is organized like an app project. Each file is one part of it: About me, Work experience, Skills, my apps…",
        targets: ["tree", "tree-toggle"],
        hints: { tree: "Click any file to open it", "tree-toggle": "Tap here to see all the files" },
    },
    {
        title: "A real app preview",
        body: "Each file shows up here as a screen of a working phone app. Tap the tabs at the bottom of the phone to move around.",
        targets: ["phone"],
        hints: { phone: "Try tapping the phone" },
        reveal: "phone",
    },
    {
        title: "Code, app, or both",
        body: "Switch between reading the code, seeing only the app, or both side by side.",
        targets: ["modes"],
        hints: { modes: "Click Design to see just the app" },
    },
    {
        title: "Find anything fast",
        body: "Looking for a company, a skill or an app? Search finds it and takes you straight there. Shortcut: press Shift twice.",
        targets: ["search"],
        hints: { search: "Click to search" },
        closeOnTargetClick: true,
    },
    {
        title: "Run the app",
        body: "Watch the project build, then the app launches on the phone. Fun to try once!",
        targets: ["run"],
        hints: { run: "Click Run" },
    },
    {
        title: "Try another app",
        body: "The menu next to Run picks which app the emulator runs. Choose easy-kitchen to try my recipe app, with its own screens, recipes and AI chef.",
        targets: ["run-config"],
        hints: { "run-config": "Click to choose an app" },
    },
    {
        title: "My career as a live log",
        body: "Logcat streams my career history as log lines. The Profiler shows the tools I develop with, and the Terminal tab understands commands like help, whoami and tools.",
        targets: ["bottom-tabs", "bottom-toggle"],
        hints: { "bottom-tabs": "Click a tab to switch", "bottom-toggle": "Tap here to open the panel" },
    },
    {
        title: "Tell me what you think",
        body: "Liked something, or spotted a bug? Leave a quick rating and a few words. It goes straight to me.",
        targets: ["feedback"],
        hints: { feedback: "Tap to leave feedback" },
        reveal: "menu",
        closeOnTargetClick: true,
    },
    {
        title: "Hunt for easter eggs",
        body: "This site hides 40 little surprises. Each one you find unlocks an achievement with a chime. The trophy shows the ones you've claimed and hints for the rest.",
        targets: ["achievements"],
        hints: { achievements: "Click the trophy to see your achievements" },
        reveal: "menu",
    },
    {
        title: "Prefer a simple résumé?",
        body: "Switch to Profile anytime for a plain one-page summary: experience, apps, skills and a contact form.",
        targets: ["view-toggle"],
        hints: { "view-toggle": "Click Profile" },
    },
];

const PAD = 6; // spotlight padding around the target
const GAP = 14; // distance between spotlight and card
const MARGIN = 12; // keep the card this far from the viewport edges

type Rect = { top: number; left: number; width: number; height: number };
type Side = "bottom" | "top" | "right" | "left" | "center";

const findTarget = (tip: Tip) => {
    for (const name of tip.targets ?? []) {
        for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) return { el, name };
        }
    }
    return null;
};

const padded = (r: DOMRect): Rect => {
    const top = Math.max(r.top - PAD, 4);
    const left = Math.max(r.left - PAD, 4);
    return {
        top,
        left,
        width: Math.min(r.right + PAD, window.innerWidth - 4) - left,
        height: Math.min(r.bottom + PAD, window.innerHeight - 4) - top,
    };
};

/** Place the card on the side of the spotlight with room for it, clamped inside the viewport. */
function placeCard(hole: Rect | null, card: { width: number; height: number }) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clampX = (x: number) => Math.min(Math.max(x, MARGIN), vw - card.width - MARGIN);
    const clampY = (y: number) => Math.min(Math.max(y, MARGIN), vh - card.height - MARGIN);
    if (!hole) return { side: "center" as Side, top: (vh - card.height) / 2, left: (vw - card.width) / 2 };

    const cx = hole.left + hole.width / 2;
    const cy = hole.top + hole.height / 2;
    const bottom = hole.top + hole.height;
    const right = hole.left + hole.width;

    if (bottom + GAP + card.height <= vh - MARGIN) return { side: "bottom" as Side, top: bottom + GAP, left: clampX(cx - card.width / 2) };
    if (hole.top - GAP - card.height >= MARGIN) return { side: "top" as Side, top: hole.top - GAP - card.height, left: clampX(cx - card.width / 2) };
    if (right + GAP + card.width <= vw - MARGIN) return { side: "right" as Side, top: clampY(cy - card.height / 2), left: right + GAP };
    if (hole.left - GAP - card.width >= MARGIN) return { side: "left" as Side, top: clampY(cy - card.height / 2), left: hole.left - GAP - card.width };
    // No room around it (a big target on a small screen, like the phone on a phone): float over its upper part, so
    // its bottom stays visible (the phone's navigation tabs, which the tip asks you to tap)
    return { side: "center" as Side, top: clampY(MARGIN), left: clampX(cx - card.width / 2) };
}

/**
 * "Tip of the Day" as a guided spotlight tour: each tip dims the screen, highlights the control it talks
 * about and points at it. The highlighted control stays clickable; clicking it moves on.
 * `onClose(dontShowAgain)` lets the parent persist the choice.
 */
/** onReveal brings a tip's target up (see Tip.reveal) and may return how to put things back when the tip ends */
export default function TipsDialog({ onClose, onReveal }: { onClose: (dontShowAgain: boolean) => void; onReveal?: (what: Reveal) => (() => void) | void }) {
    const onRevealRef = useRef(onReveal);
    useEffect(() => {
        onRevealRef.current = onReveal;
    });
    const [index, setIndex] = useState(0);
    const [dontShow, setDontShow] = useState(false);
    const [hole, setHole] = useState<Rect | null>(null);
    const [cardSize, setCardSize] = useState({ width: 340, height: 220 });
    const cardRef = useRef<HTMLDivElement>(null);
    const nextRef = useRef<HTMLButtonElement>(null);
    const targetRef = useRef<HTMLElement | null>(null);
    const [targetName, setTargetName] = useState<string | null>(null);
    const tip = TIPS[index];
    const last = index === TIPS.length - 1;

    const close = useCallback(() => onClose(dontShow), [onClose, dontShow]);
    const next = useCallback(() => (last ? close() : setIndex((i) => i + 1)), [last, close]);
    const prev = () => setIndex((i) => Math.max(i - 1, 0));

    // Measure the target (and keep measuring: panels animate, windows resize)
    useLayoutEffect(() => {
        const measure = () => {
            const found = findTarget(tip);
            targetRef.current = found?.el ?? null;
            setTargetName(found?.name ?? null);
            setHole(found ? padded(found.el.getBoundingClientRect()) : null);
        };
        // Nothing to point at yet: bring it up (a phone screen, the phone drawer), then measure again once it has
        // laid out. Through a ref, so the app re-rendering doesn't undo and redo it.
        // A target in the phone drawer may belong to the drawer the last tip opened, which its cleanup is closing:
        // open it again for this tip.
        const found = findTarget(tip);
        const closing = tip.reveal === "menu" && !!found?.el.closest("[data-tour-drawer]");
        const restore = tip.reveal && (!found || closing) ? onRevealRef.current?.(tip.reveal) : undefined;
        measure();
        const settle = setTimeout(measure, 350);
        const settleLate = setTimeout(measure, 800);
        window.addEventListener("resize", measure);
        return () => {
            clearTimeout(settle);
            clearTimeout(settleLate);
            restore?.();
            window.removeEventListener("resize", measure);
        };
    }, [tip]);

    // Keep the card's size current: its hint line appears only once a target is found, which can be after the tip
    // opens (the phone tip brings a phone screen up first), and a stale height pushed the card off a phone's screen
    useLayoutEffect(() => {
        const card = cardRef.current;
        if (!card) return;
        const update = () => {
            const { offsetWidth: width, offsetHeight: height } = card;
            setCardSize((s) => (s.width === width && s.height === height ? s : { width, height }));
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(card);
        return () => ro.disconnect();
    }, [index]);

    useEffect(() => nextRef.current?.focus({ preventScroll: true }), [index]);

    // Clicking the highlighted control does its real action, then the tour moves on
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            const target = targetRef.current;
            if (!target || !target.contains(e.target as Node)) return;
            if (tip.closeOnTargetClick) close();
            else setTimeout(next, 250);
        };
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, [tip, next, close]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
            else if (e.key === "ArrowRight") next();
            else if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [close, next]);

    const place = placeCard(hole, cardSize);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Click blocker everywhere except the spotlight, so only the highlighted control is clickable
    const blockerClip = hole
        ? `path(evenodd, "M0 0H${vw}V${vh}H0Z M${hole.left} ${hole.top}h${hole.width}v${hole.height}h${-hole.width}Z")`
        : undefined;

    // Arrow on the card edge facing the spotlight, aimed at its center
    const arrowStyle: CSSProperties | null =
        hole && place.side !== "center"
            ? place.side === "bottom" || place.side === "top"
                ? {
                      left: Math.min(Math.max(hole.left + hole.width / 2 - place.left - 7, 18), cardSize.width - 32),
                      [place.side === "bottom" ? "top" : "bottom"]: -7,
                  }
                : {
                      top: Math.min(Math.max(hole.top + hole.height / 2 - place.top - 7, 18), cardSize.height - 32),
                      [place.side === "right" ? "left" : "right"]: -7,
                  }
            : null;

    return (
        <div className="pointer-events-none fixed inset-0 z-50" role="presentation">
            {/* Dim everything; a spotlight glides to the current target */}
            {hole ? (
                <div
                    className="tour-spotlight pointer-events-none fixed rounded-xl"
                    style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }}
                    aria-hidden
                >
                    <span key={index} className="tour-pulse absolute inset-0 rounded-xl" />
                </div>
            ) : (
                <div className="tour-fade pointer-events-none fixed inset-0 bg-black/60" aria-hidden />
            )}
            <div className="pointer-events-auto fixed inset-0" style={{ clipPath: blockerClip }} onClick={(e) => e.stopPropagation()} />

            <div
                ref={cardRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="tip-title"
                aria-describedby="tip-body"
                className="tour-card pointer-events-auto fixed w-[min(340px,calc(100vw-24px))] rounded-xl border border-ide-border bg-ide-panel text-ide-text shadow-2xl"
                style={{ top: place.top, left: place.left }}
            >
                {arrowStyle && (
                    <span
                        className="absolute h-3.5 w-3.5 rotate-45 border-ide-border bg-ide-panel"
                        style={{
                            ...arrowStyle,
                            borderWidth: place.side === "bottom" ? "1px 0 0 1px" : place.side === "top" ? "0 1px 1px 0" : place.side === "right" ? "0 0 1px 1px" : "1px 1px 0 0",
                        }}
                        aria-hidden
                    />
                )}

                <div className="flex items-center justify-between px-4 pt-3">
                    <span className="text-[12.5px] font-medium uppercase tracking-wider text-ide-muted">
                        Tip {index + 1} of {TIPS.length}
                    </span>
                    <button onClick={close} className="-mr-1.5 rounded p-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label="Close tips">
                        <FiX />
                    </button>
                </div>

                <div key={index} className="tour-content px-4 pb-4 pt-1">
                    <p id="tip-title" className="text-base font-semibold text-primary">{tip.title}</p>
                    <p id="tip-body" className="mt-1.5 text-[15px] leading-relaxed">{tip.body}</p>
                    {hole && targetName && tip.hints?.[targetName] && (
                        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-medium text-primary">
                            <FiMousePointer size={12} /> {tip.hints[targetName]}
                        </p>
                    )}
                </div>

                <div className="flex gap-1 px-4" aria-hidden>
                    {TIPS.map((_, i) => (
                        <button
                            key={i}
                            tabIndex={-1}
                            onClick={() => setIndex(i)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-primary" : i < index ? "w-1.5 bg-primary/40" : "w-1.5 bg-ide-border"}`}
                        />
                    ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ide-border px-4 py-3 text-[15px]">
                    <label className="mr-auto flex items-center gap-2 text-[13px] text-ide-muted">
                        <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} className="accent-[#f4ce14]" />
                        Don't show on startup
                    </label>
                    {index > 0 && (
                        <button onClick={prev} className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-ide-muted hover:bg-ide-hover hover:text-ide-text" aria-label="Previous tip">
                            <FiArrowLeft size={14} /> Back
                        </button>
                    )}
                    <button
                        ref={nextRef}
                        onClick={next}
                        className={`inline-flex items-center gap-1 rounded px-3 py-1 font-semibold hover:brightness-110 ${last ? "bg-primary text-on-primary" : "bg-ide-selected text-white"}`}
                    >
                        {last ? "Start exploring" : <>Next <FiArrowRight size={14} /></>}
                    </button>
                </div>
            </div>
        </div>
    );
}
