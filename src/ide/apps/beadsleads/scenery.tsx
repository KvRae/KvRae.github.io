import { type CSSProperties, memo, useId } from "react";
import { BOARD_COLORS, type BoardName, type SceneName, SCENES } from "./colors.ts";
import { LINES, pointXY } from "./game.ts";

// The game's pictures, drawn in code as in the app (Scenery.kt): no image files, sharp at every size

/** Everything below a wavy line, in a 100 × 100 box */
function hill(i: number) {
    const top = 70 + i * 10;
    const points = Array.from({ length: 49 }, (_, k) => {
        const x = k / 48;
        return `${(x * 100).toFixed(1)} ${(top + 3.5 * Math.sin(x * (1.1 + i * 0.35) * 2 * Math.PI + 0.6 + i * 2.1)).toFixed(2)}`;
    });
    return `M0 100L${points.join("L")}L100 100Z`;
}
const HILLS = [0, 1, 2].map(hill);

/** The same places every time (a small fixed random sequence) */
const BITS = (() => {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 26 }, () => ({ x: next() * 100, y: next() * 100, size: 0.6 + next() * 0.8, turn: next() * 360 }));
})();

/** Sparkles at sunset, pebbles on the sand, leaves in the garden, bubbles in the ocean, stars at night */
function bitStyle(name: SceneName, size: number, turn: number, color: string): CSSProperties {
    const r = 5 * size;
    if (name === "ocean") return { width: r, height: r, border: `1px solid ${color}`, opacity: 0.6 };
    if (name === "sand") return { width: r * 0.9, height: r * 0.55, background: color, opacity: 0.35 };
    if (name === "garden") return { width: r * 1.5, height: r * 0.7, background: color, opacity: 0.3, rotate: `${turn}deg` };
    return { width: r * (name === "night" ? 0.45 : 0.7), height: r * (name === "night" ? 0.45 : 0.7), background: color, opacity: name === "night" ? 0.75 : 0.4 };
}

export const Scenery = memo(function Scenery({ name }: { name: SceneName }) {
    const { sky, hills, scatter } = SCENES[name];
    return (
        <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(circle at 50% 26%, rgb(255 255 255 / ${name === "night" ? 0.14 : 0.55}), transparent 55%), linear-gradient(${sky.join(", ")})` }}>
            {name === "sunset" && <div className="bl-sunbeams absolute left-1/2 top-[26%] aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2" />}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {HILLS.map((d, i) => (
                    <path key={i} d={d} fill={hills[i]} />
                ))}
            </svg>
            {BITS.map((b, i) => (
                <span key={i} className="absolute rounded-full" style={{ left: `${b.x}%`, top: `${b.y}%`, ...bitStyle(name, b.size, b.turn, scatter) }} />
            ))}
        </div>
    );
});

const CARVED = LINES.map(([a, , b]) => [pointXY(a), pointXY(b)].map(([x, y]) => `${x * 100} ${y * 100}`).join("L"))
    .map((d) => `M${d}`)
    .join("");

/** The board with its lines carved in; the points are the game's to draw */
export const BoardArt = memo(function BoardArt({ name, className = "", style }: { name: BoardName; className?: string; style?: CSSProperties }) {
    const c = BOARD_COLORS[name];
    const id = useId();
    return (
        <svg aria-hidden viewBox="0 0 100 100" className={className} style={style}>
            <defs>
                <linearGradient id={`${id}e`} x2="0" y2="1">
                    <stop stopColor={c.shine} />
                    <stop offset="1" stopColor={c.shade} />
                </linearGradient>
                <linearGradient id={`${id}f`} x2="0" y2="1">
                    <stop stopColor={c.face} />
                    <stop offset="1" stopColor={c.faceEnd} />
                </linearGradient>
            </defs>
            {/* A light edge on top and a dark one below make it thick */}
            <rect width="100" height="100" rx="11" fill="var(--bl-ink)" />
            <rect x="1.8" y="1.8" width="96.4" height="96.4" rx="9.2" fill={`url(#${id}e)`} />
            <rect x="3.6" y="3.6" width="92.8" height="92.8" rx="7.4" fill={`url(#${id}f)`} />
            <g fill="none" strokeWidth="2.6" strokeLinecap="round">
                <path d={CARVED} stroke={c.carvedLight} transform="translate(0 .8)" />
                <path d={CARVED} stroke={c.carved} />
            </g>
        </svg>
    );
});

/** The scene change: a disc with three beads in a line, in the colours being played with */
export function WipeDisc({ className = "" }: { className?: string }) {
    const beads = [
        { x: -7.2, r: 2.3, fill: "var(--bl-p1)" },
        { x: 7.2, r: 2.3, fill: "var(--bl-p2)" },
        { x: 0, r: 3.4, fill: "var(--bl-cream)" },
    ];
    return (
        <svg aria-hidden viewBox="-50 -50 100 100" className={className}>
            <circle r="50" fill="var(--bl-ink)" />
            <circle r="48.8" fill="var(--bl-yellow)" />
            <path d="M-7.2 0H7.2" stroke="var(--bl-ink)" strokeWidth="1.4" />
            <path d="M-7.2 0H7.2" stroke="var(--bl-cream)" strokeWidth=".6" />
            {beads.map(({ x, r, fill }) => (
                <g key={x}>
                    <circle cx={x} r={r} fill={fill} stroke="var(--bl-ink)" strokeWidth=".5" />
                    <circle cx={x - r * 0.32} cy={-r * 0.38} r={r * 0.17} fill="#fff" opacity=".9" />
                </g>
            ))}
        </svg>
    );
}
