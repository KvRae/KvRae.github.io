import type { CSSProperties } from "react";
import { shapePath, type ShapeName } from "../../utils/shapes.ts";
import type { ViewChoice } from "../../overview/WelcomeDialog.tsx";

/*
 * Miniature previews of the two modes, shown inside the splash's mode cards on hover (in place of their text): a
 * tiny IDE for Developer mode, a tiny profile page for Simple mode. Drawn with plain boxes in the site's colours (no screenshots),
 * so they stay sharp and light. Pieces rise in with a stagger each time a preview opens.
 */

const at = (i: number) => ({ "--i": i }) as CSSProperties;

function Blob({ shape, className, style }: { shape: ShapeName; className?: string; style?: CSSProperties }) {
    return (
        <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden>
            <path d={shapePath(shape)} fill="currentColor" />
        </svg>
    );
}

/** Syntax-coloured bars, like the IDE's Kotlin: [indent, [colour, width]…] */
const CODE: [number, [string, number][]][] = [
    [0, [["#cf8e6d", 18], ["#56a8f5", 34]]],
    [1, [["#c77dbb", 22], ["#6aab73", 46]]],
    [1, [["#c77dbb", 18], ["#2aacb8", 12], ["#bcbec4", 20]]],
    [1, [["#c77dbb", 26], ["#6aab73", 38]]],
    [0, [["#bcbec4", 8]]],
    [0, [["#b3ae60", 30]]],
    [0, [["#cf8e6d", 12], ["#56a8f5", 40]]],
];

function MiniIde() {
    return (
        <div className="flex h-full flex-col overflow-hidden rounded-[18px] bg-[#1e1f22]">
            {/* Toolbar: logo, view switch, run */}
            <div className="splash-mini-in flex h-[14px] shrink-0 items-center gap-1 bg-[#2b2d30] px-1.5" style={at(0)}>
                <span className="h-[7px] w-[7px] rounded-[2px] bg-[#f4ce14]" />
                <span className="h-[4px] w-8 rounded-full bg-white/25" />
                <span className="ml-auto h-[5px] w-[5px] rounded-full bg-[#5fb865]" />
                <span className="h-[6px] w-6 rounded-[2px] bg-[#f4ce14]" />
            </div>
            <div className="flex min-h-0 flex-1">
                {/* Project tree */}
                <div className="w-[48px] shrink-0 space-y-[5px] border-r border-white/5 px-1.5 pt-1.5">
                    {[30, 24, 34, 26, 30, 20].map((w, i) => (
                        <span key={i} className="splash-mini-in flex items-center gap-1" style={{ ...at(1 + i), paddingLeft: (i % 3) * 4 }}>
                            <span className={`h-[5px] w-[5px] shrink-0 rounded-[1.5px] ${i % 3 === 2 ? "bg-[#b07cf0]" : "bg-white/30"}`} />
                            <span className="h-[3px] rounded-full bg-white/20" style={{ width: w - (i % 3) * 4 }} />
                        </span>
                    ))}
                </div>
                {/* Code typing in */}
                <div className="min-w-0 flex-1 space-y-[5px] px-2 pt-1.5">
                    {CODE.map(([indent, parts], i) => (
                        <span key={i} className="flex items-center gap-[3px]" style={{ paddingLeft: indent * 8 }}>
                            <span className="mr-1 w-2 text-right font-mono text-[5px] leading-none text-white/25">{i + 1}</span>
                            {parts.map(([color, w], j) => (
                                <span key={j} className="splash-mini-type h-[4px] rounded-full" style={{ backgroundColor: color, width: w, ...at(2 + i * 1.4 + j * 0.4) }} />
                            ))}
                        </span>
                    ))}
                </div>
                {/* Emulator with the portfolio app */}
                <div className="splash-mini-in grid w-[64px] shrink-0 place-items-center bg-[#191a1c]" style={at(4)}>
                    <div className="flex h-[92%] w-[46px] flex-col overflow-hidden rounded-[9px] border-[2px] border-[#0a0a0b] bg-[#15130a]">
                        <div className="flex flex-col items-center gap-[3px] px-1 pt-1.5">
                            <Blob shape="cookie9" className="h-4 w-4 text-[#f4ce14]" />
                            <span className="h-[3px] w-6 rounded-full bg-white/70" />
                            <span className="h-[2px] w-8 rounded-full bg-[#f4ce14]/70" />
                            <span className="mt-1 flex gap-[2px]">
                                <span className="h-[5px] w-4 rounded-full bg-[#f4ce14]" />
                                <span className="h-[5px] w-4 rounded-full bg-white/15" />
                            </span>
                            <span className="mt-1 flex gap-[3px]">
                                {["#554500", "#4f4628", "#2f4f3a"].map((c) => (
                                    <Blob key={c} shape="sunny" className="h-[9px] w-[9px]" style={{ color: c }} />
                                ))}
                            </span>
                        </div>
                        <span className="mt-auto flex justify-around bg-white/5 px-1 py-[3px]">
                            {[0, 1, 2, 3].map((k) => (
                                <span key={k} className={`h-[3px] w-[5px] rounded-full ${k ? "bg-white/25" : "bg-[#f4ce14]"}`} />
                            ))}
                        </span>
                    </div>
                </div>
            </div>
            {/* Logcat */}
            <div className="h-[14px] shrink-0 border-t border-white/5 px-2 pt-[5px]">
                {[["#5fb865", 70]].map(([c, w], i) => (
                    <span key={i} className="splash-mini-in flex items-center gap-1" style={at(9 + i)}>
                        <span className="h-[3px] w-3 rounded-full bg-white/20" />
                        <span className="h-[3px] w-[3px] rounded-full" style={{ backgroundColor: c as string }} />
                        <span className="h-[3px] rounded-full bg-white/25" style={{ width: w as number }} />
                    </span>
                ))}
            </div>
        </div>
    );
}

function MiniProfile() {
    return (
        <div className="flex h-full overflow-hidden rounded-[18px] bg-[#15130a]">
            {/* Navigation rail with the FAB */}
            <div className="flex w-[26px] shrink-0 flex-col items-center gap-[7px] pt-2">
                <span className="splash-mini-in h-[11px] w-[11px] rounded-[4px] bg-[#554500]" style={at(0)} />
                {[0, 1, 2, 3, 4].map((k) => (
                    <span key={k} className={`splash-mini-in h-[4px] rounded-full ${k ? "w-[5px] bg-white/25" : "w-[11px] bg-[#4f4628]"}`} style={at(1 + k)} />
                ))}
            </div>
            <div className="min-w-0 flex-1 space-y-[5px] py-1.5 pr-1.5">
                {/* Hero card in the gold container */}
                <div className="splash-mini-in relative flex items-center gap-2 overflow-hidden rounded-[12px] bg-[#554500] p-2" style={at(1)}>
                    <Blob shape="flower" className="absolute -right-3 -top-3 h-10 w-10 text-white/[0.06]" />
                    <Blob shape="cookie9" className="h-[30px] w-[30px] shrink-0 text-[#f4ce14]" />
                    <span className="min-w-0 space-y-[4px]">
                        <span className="flex items-center gap-1">
                            <span className="block h-[6px] w-[52px] rounded-full bg-[#ffe170]" />
                            <Blob shape="sunny" className="h-[7px] w-[7px] text-[#f4ce14]" />
                        </span>
                        <span className="block h-[3px] w-[70px] rounded-full bg-[#ffe170]/60" />
                        <span className="flex gap-[3px] pt-[2px]">
                            <span className="h-[7px] w-[26px] rounded-full bg-[#f4ce14]" />
                            <span className="h-[7px] w-[26px] rounded-full bg-white/10" />
                        </span>
                    </span>
                </div>
                {/* Stat tiles on shapes */}
                <div className="flex gap-[5px]">
                    {(
                        [
                            ["cookie9", "#554500"],
                            ["flower", "#4f4628"],
                            ["sunny", "#2f4f3a"],
                        ] as [ShapeName, string][]
                    ).map(([shape, c], i) => (
                        <span key={shape} className="splash-mini-in flex flex-1 flex-col items-center gap-[3px] rounded-[9px] bg-white/[0.05] py-[5px]" style={at(3 + i)}>
                            <Blob shape={shape} className="h-[13px] w-[13px]" style={{ color: c }} />
                            <span className="h-[2.5px] w-4 rounded-full bg-white/25" />
                        </span>
                    ))}
                </div>
                {/* Segmented list (experience) */}
                <div className="space-y-[2px] overflow-hidden rounded-[9px]">
                    {[64].map((w, i) => (
                        <span key={i} className="splash-mini-in flex items-center gap-1.5 bg-white/[0.05] px-1.5 py-[4px]" style={at(6 + i)}>
                            <Blob shape={i ? "squircle" : "cookie4"} className="h-[9px] w-[9px] text-[#4f4628]" />
                            <span className="h-[3px] rounded-full bg-white/30" style={{ width: w }} />
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}

/** The mini screen a mode card shows instead of its text while hovered; `playKey` restarts the stagger */
export default function ModeMini({ view, playKey }: { view: ViewChoice; playKey: number }) {
    return (
        <div key={playKey} className="h-full w-full">
            {view === "ide" ? <MiniIde /> : <MiniProfile />}
        </div>
    );
}
