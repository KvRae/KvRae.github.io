import { type ReactNode, useEffect, useRef, useState } from "react";

/*
 * ui/strength/GrowingCastle.kt, drawn as SVG: a small, cracked tower at 0 and a strong castle at 1. On the way, the
 * wall, the towers and the flags are added one after the other, and the stone gets warmer.
 */
const OUTER = 47;
const INNER = 26;
const DARK = "#3a1d28";
const LIGHT = "#ffe0a0";
const DAWN = "#ffb48f";

const mix = (a: number, b: number, part: number) => a + (b - a) * part;
const clamp = (v: number, max = 1) => Math.min(max, Math.max(0, v));
function blend(from: string, to: string, part: number) {
    const at = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
    return `rgb(${[0, 1, 2].map((i) => Math.round(mix(at(from, i), at(to, i), clamp(part)))).join(" ")})`;
}

interface Stone {
    wall: string;
    rim: string;
}

function Tower({ x, height, width, teeth, stone }: { x: number; height: number; width: number; teeth: number; stone: Stone }) {
    if (height < 6) return null;
    const rim = Math.min(width * 0.1 + 0.8, 3);
    const left = x - width / 2;
    const tooth = (width + 2 * rim) / (2 * teeth - 1);
    return (
        <>
            <rect x={left} y={-height} width={width} height={height} fill={stone.wall} />
            <rect x={left - rim} y={-height} width={width + 2 * rim} height={4.5} fill={stone.rim} />
            {Array.from({ length: teeth }, (_, i) => (
                <rect key={i} x={left - rim + 2 * i * tooth} y={-height - 4.5} width={tooth} height={5} fill={stone.rim} />
            ))}
        </>
    );
}

const Window = ({ x, height, light }: { x: number; height: number; light: number }) =>
    height < 8 ? null : <path d="M-2.6 0v-5a2.6 2.6 0 0 1 5.2 0v5z" transform={`translate(${x} ${-height})`} fill={blend(DARK, LIGHT, light)} />;

const Flag = ({ x, height, size }: { x: number; height: number; size: number }) =>
    size <= 0 ? null : (
        <g transform={`translate(${x} ${-height - 4}) scale(${size})`}>
            <path d="M0 0V-18" stroke="#fff3dc" strokeWidth={1.5} />
            <path d="M0 -18q7 -4 15 1q-6 2 -6 5q-5 -1 -9 2z" fill={DAWN} />
        </g>
    );

/** Follows [target] with a soft spring, from wherever it is. Jumps with reduced motion. */
function useSpring(target: number) {
    const [value, setValue] = useState(target);
    const now = useRef({ value: target, speed: 0 });
    useEffect(() => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let frame = 0;
        let last = 0;
        const step = (time: number) => {
            const s = now.current;
            const dt = last ? Math.min(0.032, (time - last) / 1000) : 0.016;
            last = time;
            s.speed += (50 * (target - s.value) - 7.5 * s.speed) * dt;
            s.value += s.speed * dt;
            if (calm || (Math.abs(target - s.value) < 0.001 && Math.abs(s.speed) < 0.01)) {
                s.value = target;
                s.speed = 0;
            } else {
                frame = requestAnimationFrame(step);
            }
            setValue(s.value);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [target]);
    return value;
}

/** The words beside it say the same, so screen readers skip it. */
export default function Castle({ strength: target, className = "" }: { strength: number; className?: string }) {
    const strength = useSpring(target);
    /** How much of a part stands that is built between two strengths. A little more than 1 while it springs up. */
    const built = (from: number, to: number) => clamp((strength - from) / (to - from), 1.1);
    const warmth = clamp(built(0.1, 0.72));
    const front: Stone = { wall: blend("#6e8083", "#c4705c", warmth), rim: blend("#83969a", "#dd8c70", warmth) };
    const back: Stone = { wall: blend("#5c6e71", "#9a4c4a", warmth), rim: blend("#6e8083", "#b7625a", warmth) };
    const keep = mix(28, 88, strength);
    const keepWidth = mix(20, 34, strength);
    const second = built(0.5, 0.6);
    const inner = 68 * built(0.55, 0.7);
    const outer = 54 * built(0.36, 0.5);
    const finished = built(0.84, 1);
    const cracked = 1 - clamp((strength - 0.15) / 0.3);
    const ground = mix(26, 66, clamp(built(0, 0.4)));
    const both = (part: (side: number) => ReactNode) => [-1, 1].map((side) => <g key={side}>{part(side)}</g>);

    return (
        <svg viewBox="-68 -117 136 124" className={className} aria-hidden>
            <defs>
                <radialGradient id="hsn-glow">
                    <stop stopColor={DAWN} />
                    <stop offset="0.45" stopColor={DAWN} stopOpacity={0.5} />
                    <stop offset="0.75" stopColor={DAWN} stopOpacity={0.14} />
                    <stop offset="1" stopColor={DAWN} stopOpacity={0} />
                </radialGradient>
            </defs>
            <circle cy={-58} r={62 + 12 * finished} fill="url(#hsn-glow)" opacity={clamp(0.45 * clamp(strength) + 0.2 * finished)} />
            <Flag x={0} height={keep} size={built(0.72, 0.83)} />
            {both((side) => (
                <>
                    <Flag x={side * OUTER} height={outer} size={finished * 0.8} />
                    <Tower x={side * INNER} height={inner} width={15} teeth={2} stone={back} />
                    <Window x={side * INNER} height={inner - 18} light={built(0.62, 0.7)} />
                </>
            ))}
            <Tower x={0} height={keep} width={keepWidth} teeth={second > 0 ? 4 : 3} stone={back} />
            {cracked > 0 && <path d="M15.5 0l-3 7l3.5 5l-3 7" transform={`translate(${-keepWidth / 2} ${-keep})`} fill="none" stroke={DARK} strokeWidth={1.2} opacity={0.8 * cracked} />}
            <Window x={-keepWidth * 0.2} height={keep - 19} light={built(0.1, 0.16)} />
            {second > 0 && <Window x={keepWidth * 0.2} height={keep - 19} light={second} />}
            <Tower x={0} height={30 * built(0.18, 0.32)} width={84} teeth={9} stone={front} />
            {both((side) => (
                <>
                    <Tower x={side * OUTER} height={outer} width={20} teeth={3} stone={front} />
                    <Window x={side * OUTER} height={outer - 20} light={built(0.42, 0.5)} />
                </>
            ))}
            <g transform={`scale(${mix(0.45, 1, strength)})`}>
                <path d="M-7.5 0v-12.5a7.5 7.5 0 0 1 15 0v12.5z" fill={blend(DARK, LIGHT, finished)} />
                {strength > 0.3 && <path d="M-2.6 0v-20M2.6 0v-20M-7.5 -6h15M-7.5 -12.5h15" stroke={front.wall} strokeWidth={1.2} fill="none" />}
            </g>
            <ellipse cy={1} rx={ground} ry={4.5} fill={blend("#4a5c5e", "#e9b48a", warmth)} />
        </svg>
    );
}
