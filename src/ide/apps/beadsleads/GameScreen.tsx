import { type CSSProperties, Fragment, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";
import type { IconType } from "react-icons";
import { MdBalance, MdHome, MdLightbulb, MdPause, MdPlayArrow, MdReplay, MdUndo, MdVolumeOff, MdVolumeUp } from "react-icons/md";
import { screenScale } from "../../../utils/screenScale.ts";
import { Backdrop, BeadDot, Btn, LevelDots, Note, Panel, RoundBtn, type Tone } from "./components.tsx";
import { apply, bestMove, canMove, centerClosed, cpuMove, EMPTY, hasMoves, LEVELS, movable, nearestPoint, owner, pointXY, positionKey, randomMove, verdict, winningLine } from "./game.ts";
import { useSize } from "./hooks.ts";
import { BoardArt } from "./scenery.tsx";
import { BACKGROUNDS, BOARDS, type BlState, firstPlayer, HINTS, type Match, newMatch, saveSettings, saveStats, TIMERS, UNDO_EVERY, useBl } from "./state.ts";
import { S } from "./strings.ts";

const CARD_H = 48;
/** Landscape cards stack the name over the status, so they are taller */
const CARD_TALL = 56;
const GAP = 10;

/**
 * Stage geometry: each player's card and tray of three slots, and the board. Portrait stacks them (CPU / player 2
 * on top, you below); a screen wider than tall puts each player in a column beside the board.
 */
function layout(w: number, h: number) {
    const landscape = w > h * 1.15;
    if (!landscape) {
        // Two cards, two trays (1.5 beads tall, beads are 17% of the board) and the board, with gaps between
        const board = Math.max(120, Math.min(w * 0.84, (h - 2 * CARD_H - 4 * GAP) / 1.51));
        const bead = board * 0.17;
        const tray = bead * 1.5;
        const y0 = Math.max(0, (h - (2 * CARD_H + 4 * GAP + 2 * tray + board)) / 2);
        const top = y0 + CARD_H + 2 * GAP + tray;
        const left = (w - board) / 2;
        const trayY = { 2: y0 + CARD_H + GAP + tray / 2, 1: top + board + GAP + tray / 2 };
        const cardW = Math.min(w - 24, board + 24);
        return {
            board,
            bead,
            left,
            top,
            landscape,
            tray: (p: 1 | 2, slot: number): [number, number] => [w / 2 + (slot - 1) * bead * 1.4, trayY[p]],
            card: (p: 1 | 2) => ({ left: (w - cardW) / 2, top: p === 2 ? y0 : top + board + 2 * GAP + tray, width: cardW }),
            point: (p: number): [number, number] => [left + pointXY(p)[0] * board, top + pointXY(p)[1] * board],
        };
    }
    const col = Math.min(150, Math.max(112, w * 0.22));
    const board = Math.max(120, Math.min(h * 0.88, w - 2 * col - 6 * GAP));
    const bead = board * 0.17;
    const left = (w - board) / 2;
    const top = (h - board) / 2;
    const colX = { 1: left - GAP * 1.5 - col / 2, 2: left + board + GAP * 1.5 + col / 2 };
    return {
        board,
        bead,
        left,
        top,
        landscape,
        tray: (p: 1 | 2, slot: number): [number, number] => [colX[p], top + CARD_TALL + GAP + bead * 0.85 + slot * bead * 1.35],
        card: (p: 1 | 2) => ({ left: colX[p] - col / 2, top, width: col }),
        point: (p: number): [number, number] => [left + pointXY(p)[0] * board, top + pointXY(p)[1] * board],
    };
}

/**
 * Plays a move and ends the match on a line, when the other player can't move, or on a position seen three times.
 * Only games against the CPU count in the stats; the series score counts this sitting.
 */
function commit(s: BlState, bead: number, to: number): BlState {
    const m = s.match;
    const beads = apply(m.beads, bead, to);
    const turn = owner(bead) === 1 ? 2 : 1;
    const key = positionKey(beads, turn);
    const seen = { ...m.seen, [key]: (m.seen[key] ?? 0) + 1 };
    const blocked = !winningLine(beads, owner(bead)) && !hasMoves(beads, turn, m.fair);
    const winner = winningLine(beads, owner(bead)) || blocked ? owner(bead) : 0;
    const draw = !winner && seen[key] >= 3;
    const past = [...m.past, { beads: m.beads, turn: m.turn, moves: m.moves, seen: m.seen, last: m.last }];
    const next = { ...m, beads, turn, seen, moves: m.moves + 1, last: { bead, to }, past, hint: null } as const;
    if (!winner && !draw) return { ...s, match: next };
    let stats = s.stats;
    if (m.mode === "cpu") {
        const won = winner === 1;
        // A draw keeps the streak
        const streak = won ? stats.streak + 1 : draw ? stats.streak : 0;
        const wins: typeof stats.wins = [...stats.wins];
        if (won) wins[LEVELS.indexOf(m.level)]++;
        stats = { played: stats.played + 1, wins, streak, best: Math.max(stats.best, streak) };
        saveStats(stats);
    }
    const series = { p1: s.series.p1 + (winner === 1 ? 1 : 0), p2: s.series.p2 + (winner === 2 ? 1 : 0) };
    return { ...s, stats, series, match: { ...next, turn: null, winner, draw, blocked, line: winner ? winningLine(beads, winner) : null } };
}

/** The moves to take back: against the CPU, yours and its answer. 0 when there is nothing to undo. */
const undoCount = (m: Match) => {
    const count = m.mode === "cpu" && m.turn === 1 ? 2 : 1;
    return m.winner || m.draw || m.past.length < count ? 0 : count;
};

/** Your turns left before a help can be used again */
const turnsUntil = (m: Match, moves: number) => Math.max(0, Math.floor((moves - m.moves + 1) / 2));

const Thinking = () => (
    <span aria-hidden className="ml-0.5 inline-flex gap-0.5">
        {[0, 1, 2].map((i) => (
            <span key={i} className="bl-dot h-1 w-1 rounded-full bg-current" style={{ "--i": i } as CSSProperties} />
        ))}
    </span>
);

/**
 * A player's bead. On their turn it counts down: the seconds left on the bead, and a ring around it that empties,
 * turning yellow halfway and red for the last three seconds.
 */
function TurnCounter({ player, size, clock }: { player: 1 | 2; size: number; clock?: { left: number; limit: number } }) {
    if (!clock)
        return (
            <span className="grid shrink-0 place-items-center" style={{ width: size, height: size }}>
                <BeadDot player={player} size={size * 0.8} />
            </span>
        );
    const { left, limit } = clock;
    const color = left <= 3000 ? "var(--bl-red)" : left <= limit / 2 ? "var(--bl-yellow)" : "var(--bl-green)";
    return (
        <span aria-hidden className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
            <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90" fill="none">
                <circle cx="20" cy="20" r="16.8" stroke="var(--bl-ink)" strokeWidth="6.4" />
                <circle cx="20" cy="20" r="16.8" stroke={color} strokeWidth="3.8" pathLength={1} strokeDasharray={`${Math.max(0, Math.min(1, left / limit))} 1`} />
            </svg>
            <BeadDot player={player} size={size * 0.7} className="border-2" />
            <span className="bl-ink absolute text-[14px] leading-none tabular-nums">{Math.max(0, Math.ceil(left / 1000))}</span>
        </span>
    );
}

/** A player's card: their bead, name, what they're doing and their wins this sitting. Lights up on their turn. */
function PlayerCard({ player, name, status, active, wins, thinking, tall, style, clock }: { player: 1 | 2; name: string; status: string; active: boolean; wins: number; thinking: boolean; tall: boolean; style: CSSProperties; clock?: { left: number; limit: number } }) {
    return (
        <div
            aria-live={active ? "polite" : undefined}
            className={`absolute flex items-center gap-2 rounded-2xl border-[3px] border-[var(--bl-ink)] px-1.5 transition-all duration-300 ${active ? "scale-[1.02] bg-[var(--bl-cream)] shadow-[0_4px_0_var(--bl-ink),0_0_0_4px_var(--bl-yellow),0_4px_0_4px_var(--bl-yellow)]" : "bg-[var(--bl-cream-2)] shadow-[0_4px_0_var(--bl-ink)]"}`}
            style={{ height: tall ? CARD_TALL : CARD_H, ...style }}
        >
            <TurnCounter player={player} size={tall ? 32 : 36} clock={clock} />
            <div className="min-w-0 flex-1">
                <p className="truncate font-fredoka text-[14.5px] font-bold leading-tight text-on-surface">{name}</p>
                <p className={`flex items-center truncate font-fredoka text-[10.5px] font-bold leading-tight ${active ? "text-[var(--bl-green-d)]" : "text-on-surface-variant"}`}>
                    {status}
                    {thinking && <Thinking />}
                </p>
            </div>
            <span
                aria-label={`${S.score} ${wins}`}
                className={`grid h-7 min-w-7 shrink-0 place-items-center rounded-full border-[3px] border-[var(--bl-ink)] bg-[var(--bl-yellow)] px-1 font-fredoka text-[14px] font-bold leading-none text-on-surface ${tall ? "absolute -right-2 -top-3" : ""}`}
            >
                {wins}
            </span>
        </div>
    );
}

/** A help with a pause between uses: faded while it isn't ready, with the number of turns to wait */
function WaitBtn({ icon, label, wait, ready, tone, onClick }: { icon: IconType; label: string; wait: number; ready: boolean; tone: Tone; onClick: () => void }) {
    return (
        <span className="relative">
            <RoundBtn icon={icon} label={label} onClick={onClick} tone={tone} size={36} className={ready ? "" : "opacity-50"} />
            {wait > 0 && (
                <span aria-hidden className="pointer-events-none absolute -bottom-1.5 -right-1 grid h-[18px] w-[18px] place-items-center rounded-full border-2 border-[var(--bl-ink)] bg-[var(--bl-cream)] font-fredoka text-[11px] font-bold leading-none text-on-surface">
                    {wait}
                </span>
            )}
        </span>
    );
}

/** Confetti in the winner's colour, gold and white, bursting from the board's centre */
function Confetti({ player, x, y, spread }: { player: 1 | 2; x: number; y: number; spread: number }) {
    const pieces = useMemo(
        () =>
            Array.from({ length: 30 }, (_, i) => {
                const angle = (i / 30) * Math.PI * 2 + Math.random() * 0.4;
                const dist = spread * (0.45 + Math.random() * 0.7);
                return {
                    dx: Math.cos(angle) * dist,
                    dy: Math.sin(angle) * dist - spread * 0.25,
                    r: Math.random() * 540 - 270,
                    size: 6 + Math.random() * 8,
                    color: i % 3 === 0 ? "var(--bl-yellow)" : i % 3 === 1 ? `var(--bl-p${player})` : "#fff",
                    round: i % 2 === 0,
                    delay: Math.random() * 120,
                };
            }),
        [player, spread],
    );
    return (
        <div aria-hidden className="pointer-events-none absolute z-20" style={{ left: x, top: y }}>
            {pieces.map((p, i) => (
                <span
                    key={i}
                    className={`bl-confetti absolute border-2 border-[var(--bl-ink)] ${p.round ? "rounded-full" : "rounded-[2px]"}`}
                    style={{ width: p.size, height: p.round ? p.size : p.size * 0.6, background: p.color, "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--r": `${p.r}deg`, "--d": `${p.delay}ms` } as CSSProperties}
                />
            ))}
        </div>
    );
}

/** The game, against the CPU or with two players on one phone */
export default function GameScreen() {
    const { state, update, go, play } = useBl();
    const { match: m, settings } = state;
    const [stageRef, size] = useSize<HTMLDivElement>();
    const g = layout(size.w, size.h);
    const [drag, setDrag] = useState<{ bead: number; x: number; y: number; dx: number; dy: number; moved: boolean; target: number | null } | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const [bounce, setBounce] = useState<{ bead: number; key: number } | null>(null);
    /** A short hint after picking a bead that can't go anywhere */
    const [notice, setNotice] = useState<{ text: string; key: number } | null>(null);
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 1800);
        return () => clearTimeout(timer);
    }, [notice]);

    const cpu = m.mode === "cpu";
    const done = !!m.winner || m.draw;
    const live = !done && !m.paused;
    const mayMove = (bead: number) => live && (m.turn === null || m.turn === owner(bead)) && !(cpu && owner(bead) === 2);
    const fits = (bead: number, to: number) => canMove(m.beads, bead, to, m.fair);

    // Solve the game while you think about your first move, so the CPU answers at once
    useEffect(() => {
        if (!cpu) return;
        const timer = setTimeout(() => verdict(EMPTY, 1), 50);
        return () => clearTimeout(timer);
    }, [cpu]);

    // The CPU answers after a short think (longer when it's harder)
    useEffect(() => {
        if (!cpu || m.turn !== 2 || done || m.paused) return;
        const think = { easy: 450, normal: 650, hard: 850 }[m.level] + Math.random() * 300;
        const timer = setTimeout(() => {
            update((s) => {
                const cur = s.match;
                if (cur.turn !== 2 || cur.winner || cur.draw || cur.paused) return s;
                const [bead, to] = cpuMove(cur.beads, cur.level, cur.seen, cur.fair);
                return commit(s, bead, to);
            });
            play("drop");
        }, think);
        return () => clearTimeout(timer);
    }, [cpu, m.turn, done, m.paused, m.moves, m.level, update, play]);

    // Move timer: a player who runs out of time gets a random legal move played for them. It restarts on every move
    // and stops while paused; the CPU's runs too, though it never thinks that long. Before the first move of a
    // two-player game either player may start, so both cards count down and a random player moves at zero.
    const limit = TIMERS[settings.timer] * 1000;
    const clocked = limit > 0 && live;
    const clockKey = `${m.id}-${m.moves}-${m.turn}-${limit}`;
    const [clock, setClock] = useState({ key: clockKey, left: limit });
    const left = clock.key === clockKey ? clock.left : limit;
    const leftRef = useRef(left);
    leftRef.current = left;
    useEffect(() => {
        if (!clocked) return;
        const turn = m.turn;
        const moves = m.moves;
        const start = performance.now();
        const from = leftRef.current;
        let secs = Math.ceil(from / 1000);
        const timer = setInterval(() => {
            const rest = from - (performance.now() - start);
            setClock({ key: clockKey, left: Math.max(0, rest) });
            const now = Math.ceil(rest / 1000);
            // The last five seconds tick, the last three louder
            if (now < secs && now > 0 && now <= 5) play(now <= 3 ? "tick-last" : "tick");
            secs = now;
            if (rest > 0) return;
            clearInterval(timer);
            setDrag(null);
            setSelected(null);
            update((s) => {
                const cur = s.match;
                if (cur.moves !== moves || cur.turn !== turn || cur.winner || cur.draw || cur.paused) return s;
                const [bead, to] = randomMove(cur.beads, turn ?? (Math.random() < 0.5 ? 1 : 2), cur.fair);
                return commit(s, bead, to);
            });
            play("time-up");
            setNotice({ text: S.timeUp, key: Date.now() });
        }, 100);
        return () => clearInterval(timer);
    }, [clocked, clockKey, m.moves, m.turn, update, play]);

    // The winning line draws itself, confetti flies, then the result card
    useEffect(() => {
        if (!done || m.over) return;
        play("game-over");
        const timer = setTimeout(() => update((s) => ({ ...s, match: { ...s.match, over: true } })), m.draw ? 700 : 1500);
        return () => clearTimeout(timer);
    }, [done, m.over, m.draw, update, play]);

    const move = (bead: number, to: number | null) => {
        setSelected(null);
        if (to === null || !fits(bead, to)) {
            play("fail");
            if (to === 4 && centerClosed(m.beads, m.fair)) setNotice({ text: S.fairStartNotice, key: Date.now() });
            setBounce({ bead, key: Date.now() });
            return;
        }
        play("drop");
        update((s) => commit(s, bead, to));
    };

    const restOf = (bead: number): [number, number] => {
        const spot = m.beads[bead];
        return spot === null ? g.tray(owner(bead), bead % 3) : g.point(spot);
    };

    // Pointer position in the stage's own pixels (the emulator may be zoomed to fit the preview)
    const local = (e: { clientX: number; clientY: number }) => {
        const el = stageRef.current!;
        const r = el.getBoundingClientRect();
        const scale = screenScale(el);
        return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale] as const;
    };
    const targetAt = (bead: number, x: number, y: number) => {
        const p = nearestPoint((x - g.left) / g.board, (y - g.top) / g.board);
        return p !== null && fits(bead, p) ? p : null;
    };

    const onDown = (bead: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (!mayMove(bead) || e.button !== 0) return;
        e.stopPropagation();
        if (!movable(m.beads, bead, m.fair)) {
            play("fail");
            setSelected(null);
            setBounce({ bead, key: Date.now() });
            setNotice({ text: m.beads[bead] !== null && m.beads.some((p, b) => p === null && owner(b) === owner(bead)) ? S.placeFirst : S.stuckHint, key: Date.now() });
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        const [x, y] = local(e);
        const [rx, ry] = restOf(bead);
        setDrag({ bead, x, y, dx: rx - x, dy: ry - y, moved: false, target: null });
    };
    const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (!drag) return;
        const [x, y] = local(e);
        const moved = drag.moved || Math.hypot(x - drag.x, y - drag.y) > 5;
        setDrag({ ...drag, x, y, moved, target: moved ? targetAt(drag.bead, x + drag.dx, y + drag.dy) : null });
    };
    const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
        if (!drag) return;
        const d = drag;
        setDrag(null);
        if (!d.moved) {
            // A tap picks the bead up; tap a point to put it down
            setSelected((cur) => (cur === d.bead ? null : d.bead));
            return;
        }
        const [x, y] = local(e);
        move(d.bead, nearestPoint((x + d.dx - g.left) / g.board, (y + d.dy - g.top) / g.board));
    };

    const restart = () => {
        setSelected(null);
        update((s) => ({ ...s, match: newMatch(s.match.mode, s.match.level, firstPlayer(s.match.mode, s.settings, s.match.first), s.settings.fairStart) }));
    };
    const pause = (paused: boolean) => update((s) => ({ ...s, match: { ...s.match, paused } }));

    // Both helps need a few turns before the next one
    const hintEvery = HINTS[settings.hints];
    const hintWait = turnsUntil(m, m.hintReadyAt);
    const canHint = live && m.turn === 1 && hintWait === 0;
    const showHint = () => {
        if (canHint) update((s) => ({ ...s, match: { ...s.match, hint: bestMove(s.match.beads, 1, s.match.seen, s.match.fair), hintReadyAt: s.match.moves + 2 * hintEvery } }));
    };
    const undoWait = turnsUntil(m, m.undoReadyAt);
    const canUndo = live && undoWait === 0 && undoCount(m) > 0;
    const undo = () => {
        if (!canUndo) return;
        setSelected(null);
        setDrag(null);
        update((s) => {
            const count = undoCount(s.match);
            if (!count) return s;
            const back = s.match.past[s.match.past.length - count];
            return { ...s, match: { ...s.match, ...back, past: s.match.past.slice(0, -count), hint: null, undoReadyAt: back.moves + 2 * UNDO_EVERY } };
        });
    };
    const toggleSound = () =>
        update((s) => {
            const next = { ...s.settings, sound: !s.settings.sound };
            saveSettings(next);
            return { ...s, settings: next };
        });

    const name = (p: 1 | 2) => (p === 1 ? (cpu ? S.you : S.player1) : cpu ? S.cpu : S.player2);
    const status = (p: 1 | 2) => {
        const active = live && (m.turn === p || m.turn === null);
        if (!active) return S.waiting;
        if (m.turn === null) return S.whoStarts;
        return cpu && p === 2 ? S.thinking : S.yourTurn;
    };
    const holding = drag?.moved ? drag.bead : selected;
    const ready = size.w > 0;
    const [cx, cy] = [g.left + g.board / 2, g.top + g.board / 2];
    const humanWon = !cpu || m.winner === 1;
    // First drop of the game, then each player's first slide once the trays are empty
    const human = m.turn !== null && !(cpu && m.turn === 2);
    // With a fair start, the first beads' hint says where they can't go
    const hint = (human || m.turn === null) && centerClosed(m.beads, m.fair) ? S.fairStartHint : m.moves === 0 ? S.dragHint : human && (m.moves === 6 || m.moves === 7) ? S.slideHint : null;

    return (
        <div className="relative h-full select-none">
            <Backdrop name={BACKGROUNDS[settings.background]} />

            {/* Pause, the mode, and the helps (or the sound, with two players) */}
            <header className="absolute inset-x-0 top-0 z-10 flex h-14 items-center gap-1.5 px-2.5">
                <RoundBtn icon={MdPause} label={S.pause} onClick={() => pause(true)} size={36} />
                <div className="flex min-w-0 flex-1 justify-center">
                    <div className="flex items-center gap-1.5 rounded-full border-[3px] border-[var(--bl-ink)] bg-[var(--bl-cream)] px-2.5 py-1 shadow-[0_3px_0_var(--bl-ink)]">
                        {cpu && <LevelDots level={m.level} />}
                        <span className="font-fredoka text-[13px] font-bold text-on-surface">{cpu ? S.levels[m.level].name : S.vsPlayer}</span>
                    </div>
                </div>
                {settings.undo && <WaitBtn icon={MdUndo} label={undoWait ? S.undoWait(undoWait) : S.undo} wait={undoWait} ready={canUndo} tone="cream" onClick={undo} />}
                {cpu && hintEvery > 0 ? (
                    <WaitBtn icon={MdLightbulb} label={hintWait ? S.hintWait(hintWait) : S.hint} wait={hintWait} ready={hintWait === 0} tone="yellow" onClick={showHint} />
                ) : (
                    <RoundBtn icon={settings.sound ? MdVolumeUp : MdVolumeOff} label={S.sound} onClick={toggleSound} size={36} />
                )}
            </header>

            <div ref={stageRef} className="absolute inset-x-0 bottom-0 top-14" style={{ touchAction: "none" }}>
                {ready && (
                    <>
                        {([2, 1] as const).map((p) => {
                            const active = live && (m.turn === p || m.turn === null);
                            return (
                                <PlayerCard
                                    key={p}
                                    player={p}
                                    name={name(p)}
                                    tall={g.landscape}
                                    status={status(p)}
                                    active={active}
                                    thinking={active && cpu && p === 2}
                                    wins={p === 1 ? state.series.p1 : state.series.p2}
                                    style={g.card(p)}
                                    clock={clocked && (m.turn === p || m.turn === null) ? { left, limit } : undefined}
                                />
                            );
                        })}

                        {/* Tray slots: holes where waiting beads sit */}
                        {([1, 2] as const).flatMap((p) =>
                            [0, 1, 2].map((slot) => {
                                const [x, y] = g.tray(p, slot);
                                const s = g.bead * 1.14;
                                return <span key={`${p}-${slot}`} aria-hidden className="bl-slot absolute" style={{ left: x - s / 2, top: y - s / 2, width: s, height: s }} />;
                            }),
                        )}

                        <BoardArt name={BOARDS[settings.board]} className="absolute drop-shadow-[0_6px_0_rgb(59_35_20/0.3)]" style={{ left: g.left, top: g.top, width: g.board, height: g.board }} />

                        {/* The nine points. Those the bead in hand can reach open up, the one under it lights up, and a hint pulses.
                            The dot is apart from the ring, so it is never seen large as a point closes. */}
                        {Array.from({ length: 9 }, (_, p) => {
                            const [x, y] = g.point(p);
                            const target = holding !== null && holding !== undefined && fits(holding, p);
                            const hot = drag?.moved && drag.target === p;
                            const hinted = m.hint?.[1] === p;
                            const s = hot ? g.bead * 1.1 : target || hinted ? g.bead * 0.92 : g.bead * 0.3;
                            return (
                                <Fragment key={p}>
                                    <span
                                        aria-hidden
                                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--bl-ink)] transition-opacity duration-150 ${target || hinted ? "opacity-0" : ""}`}
                                        style={{ left: x, top: y, width: g.bead * 0.3, height: g.bead * 0.3 }}
                                    />
                                    <button
                                        type="button"
                                        tabIndex={target ? 0 : -1}
                                        aria-label={`Point ${p + 1}`}
                                        disabled={!target}
                                        onClick={() => selected !== null && move(selected, p)}
                                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] transition-all duration-150 ${hot || hinted ? "border-[var(--bl-ink)] bg-[var(--bl-yellow)]" : "border-dashed border-[var(--bl-ink)]/60 bg-white/55 hover:bg-[var(--bl-yellow)]/70"} ${hinted ? "bl-hint" : ""} ${target || hinted ? "" : "opacity-0"}`}
                                        style={{ left: x, top: y, width: s, height: s }}
                                    />
                                </Fragment>
                            );
                        })}

                        {/* Where the last bead landed */}
                        {m.last && (
                            <span
                                key={m.moves}
                                aria-hidden
                                className="bl-ring pointer-events-none absolute rounded-full border-[3px] border-white"
                                style={{ left: g.point(m.last.to)[0], top: g.point(m.last.to)[1], width: g.bead, height: g.bead, animationDelay: cpu && owner(m.last.bead) === 2 ? "220ms" : undefined }}
                            />
                        )}

                        {m.beads.map((_, bead) => {
                            const dragging = drag?.bead === bead && drag.moved;
                            const [x, y] = dragging ? [drag.x + drag.dx, drag.y + drag.dy] : restOf(bead);
                            const player = owner(bead);
                            const spot = m.beads[bead];
                            const inLine = !!m.line && spot !== null && m.line.includes(spot) && player === m.winner;
                            const can = mayMove(bead);
                            const landed = m.last?.bead === bead;
                            const shaking = bounce?.bead === bead;
                            // A CPU bead lands after its 300 ms flight
                            const flight = landed && cpu && player === 2 ? { animationDelay: "220ms" } : undefined;
                            return (
                                <button
                                    key={bead}
                                    type="button"
                                    aria-label={`${name(player)} bead ${(bead % 3) + 1}`}
                                    aria-pressed={selected === bead}
                                    disabled={!can}
                                    onPointerDown={onDown(bead)}
                                    onPointerMove={onMove}
                                    onPointerUp={onUp}
                                    onPointerCancel={() => setDrag(null)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setSelected((cur) => (cur === bead ? null : bead));
                                        }
                                    }}
                                    className={`absolute rounded-full outline-offset-4 ${dragging ? "z-20 cursor-grabbing" : `z-10 ${can ? "bl-lift cursor-grab" : ""}`} ${dragging ? "" : "transition-[left,top] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]"}`}
                                    style={{ left: x - g.bead / 2, top: y - g.bead / 2, width: g.bead, height: g.bead }}
                                >
                                    <span
                                        key={`${landed ? m.moves : 0}-${shaking ? bounce.key : 0}`}
                                        style={flight}
                                        className={`block h-full w-full rounded-full transition-transform duration-150 ${dragging ? "scale-125 drop-shadow-[0_8px_6px_rgb(59_35_20/0.35)]" : selected === bead ? "scale-110 ring-4 ring-[var(--bl-yellow)]" : m.hint?.[0] === bead ? "bl-hint-bead" : ""} ${inLine ? "bl-win" : shaking ? "bl-shake" : landed ? "bl-land" : ""} ${done && !inLine ? "opacity-60" : ""}`}
                                    >
                                        <span className="bl-bead block h-full w-full" style={{ "--bead": `var(--bl-p${player})` } as CSSProperties} />
                                    </span>
                                </button>
                            );
                        })}

                        {/* The winning line, drawn across its three points */}
                        {m.line && (
                            <svg aria-hidden className="pointer-events-none absolute z-10 overflow-visible" style={{ left: 0, top: 0, width: size.w, height: size.h }}>
                                {(
                                    [
                                        ["var(--bl-ink)", g.bead * 0.36],
                                        ["var(--bl-yellow)", g.bead * 0.2],
                                    ] as const
                                ).map(([stroke, width]) => (
                                    <line
                                        key={stroke}
                                        className="bl-line"
                                        pathLength={1}
                                        x1={g.point(m.line![0])[0]}
                                        y1={g.point(m.line![0])[1]}
                                        x2={g.point(m.line![2])[0]}
                                        y2={g.point(m.line![2])[1]}
                                        stroke={stroke}
                                        strokeWidth={width}
                                        strokeLinecap="round"
                                    />
                                ))}
                            </svg>
                        )}
                        {m.winner > 0 && humanWon && <Confetti player={m.winner as 1 | 2} x={cx} y={cy} spread={g.board * 0.85} />}

                        {/* Hints sit on the board's bottom edge, clear of every point */}
                        {live && !m.hint && (hint || notice) && (
                            <p
                                key={notice?.key ?? hint}
                                className="bl-pop pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-[3px] border-[var(--bl-ink)] bg-[var(--bl-cream)] px-3 py-1 font-fredoka text-[12px] font-semibold text-on-surface shadow-[0_3px_0_var(--bl-ink)]"
                                style={{ left: cx, top: g.top + g.board }}
                            >
                                {notice?.text ?? hint}
                            </p>
                        )}
                    </>
                )}
            </div>

            {m.paused && (
                <div className="bl-bleed absolute inset-x-0 z-30 flex flex-col items-center justify-center-safe overflow-y-auto bg-[rgb(59_35_20/0.45)] px-4 pt-[calc(2rem+var(--phone-inset-top,0px))] pb-[calc(1rem+var(--phone-inset-bottom,0px))] backdrop-blur-[2px]">
                    <Panel title={S.pauseMenu} tone="blue" width={220}>
                        {/* What fair start means, where it's easy to check mid-game */}
                        {m.fair && (
                            <div className="bl-in mb-3 flex w-full items-start gap-2 rounded-2xl bg-[rgb(59_35_20/0.06)] px-3 py-2.5" style={{ "--i": 0 } as CSSProperties}>
                                <MdBalance aria-hidden size={20} className="mt-0.5 shrink-0 text-on-surface" />
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-fredoka text-[13px] font-bold leading-tight text-on-surface">{S.fairStartOn}</span>
                                    <span className="font-fredoka text-[11.5px] font-medium leading-snug text-on-surface-variant">{S.fairStartNote}</span>
                                </div>
                            </div>
                        )}
                        <div className="flex w-full flex-col gap-3">
                            <Btn i={1} tone="green" icon={MdPlayArrow} onClick={() => pause(false)}>
                                {S.resume}
                            </Btn>
                            <Btn i={2} tone="yellow" icon={MdReplay} onClick={restart}>
                                {S.restart}
                            </Btn>
                            <Btn i={3} tone="cream" size="sm" icon={MdHome} onClick={() => go("menu", { menuPanel: "main" })}>
                                {S.mainMenu}
                            </Btn>
                        </div>
                    </Panel>
                </div>
            )}

            {m.over && (
                <div className="bl-bleed absolute inset-x-0 z-30 flex flex-col items-center justify-center-safe overflow-y-auto bg-[rgb(59_35_20/0.5)] px-4 pt-[calc(2rem+var(--phone-inset-top,0px))] pb-[calc(1rem+var(--phone-inset-bottom,0px))] backdrop-blur-[2px]">
                    <Panel
                        title={m.draw ? S.draw : !cpu ? S.playerWins(name(m.winner as 1 | 2)) : humanWon ? S.youWin : S.youLose}
                        tone={m.draw ? "blue" : humanWon ? "green" : "red"}
                        width={g.landscape ? 300 : 240}
                    >
                        <div className={`relative grid w-full place-items-center ${g.landscape ? "h-14" : "h-24"}`}>
                            {!m.draw && humanWon && <div aria-hidden className="bl-rays absolute h-40 w-40" />}
                            {m.winner > 0 ? (
                                <BeadDot player={m.winner as 1 | 2} size={g.landscape ? 44 : 58} className="bl-land relative" />
                            ) : (
                                <div aria-hidden className="relative flex -space-x-2">
                                    <BeadDot player={1} size={46} className="bl-land" />
                                    <BeadDot player={2} size={46} className="bl-land" style={{ animationDelay: "120ms" }} />
                                </div>
                            )}
                        </div>
                        <div role="status">
                            {(m.draw || m.blocked || cpu) && (
                                <Note i={2} className="mt-1">
                                    {m.draw ? S.drawWhy : m.blocked ? S.blockedWhy(name(m.winner === 1 ? 2 : 1)) : m.winner === 1 ? S.beatCpu(S.levels[m.level].name) : S.cpuBeatYou}
                                </Note>
                            )}
                            {cpu && m.winner === 1 && state.stats.streak > 1 && <p className="bl-in mt-1 text-center font-fredoka text-[13.5px] font-bold text-[var(--bl-green-d)]" style={{ "--i": 3 } as CSSProperties}>{S.streakNow(state.stats.streak)}</p>}
                        </div>
                        <div className="bl-in mt-3 flex items-center gap-2 rounded-full border-[3px] border-[var(--bl-ink)] bg-white px-3 py-1" style={{ "--i": 3 } as CSSProperties} aria-label={`${S.score} ${state.series.p1} – ${state.series.p2}`}>
                            <BeadDot player={1} size={16} className="border-2" />
                            <span className="font-fredoka font-bold text-[18px] tabular-nums text-on-surface">
                                {state.series.p1} – {state.series.p2}
                            </span>
                            <BeadDot player={2} size={16} className="border-2" />
                        </div>
                        <div className={`mt-4 flex w-full gap-2.5 ${g.landscape ? "flex-row items-center [&>*]:flex-1" : "flex-col"}`}>
                            <Btn i={4} size={g.landscape ? "md" : "lg"} tone="green" icon={MdReplay} onClick={restart}>
                                {S.replay}
                            </Btn>
                            <Btn i={5} tone="cream" size="sm" icon={MdHome} onClick={() => go("menu", { menuPanel: "main" })}>
                                {S.mainMenu}
                            </Btn>
                        </div>
                    </Panel>
                </div>
            )}
        </div>
    );
}
