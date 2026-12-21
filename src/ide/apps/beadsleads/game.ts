/**
 * The rules of BeadsLeads, as in the app's domain module: a 3×3 board with both diagonals, three beads each.
 * Player 1 has beads 0–2, player 2 (or the CPU) beads 3–5.
 *
 * While you have beads in your tray you place one on any free point; once all three are on the board, a bead only
 * slides along a line to the next point, if it is free, so it can never jump over a bead. Three on a row, a column
 * or a diagonal win; the same position a third time is a draw. There are only about 6,800 positions, so they are
 * all solved once (retrograde analysis) and the CPU reads the answer.
 */

/** Board point index (0–8, row by row from the top-left), or null for a bead still in its tray */
export type Spot = number | null;
export type Beads = Spot[];
export type Level = "easy" | "normal" | "hard";
export const LEVELS: Level[] = ["easy", "normal", "hard"];

/** Point centres on the board, as fractions of its size */
export const GRID = [0.14, 0.5, 0.86];
export const pointXY = (p: number): [number, number] => [GRID[p % 3], GRID[Math.floor(p / 3)]];

/** How near a point a bead has to be dropped, in board fractions */
export const SNAP = 0.4 * (GRID[1] - GRID[0]);

export const LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];
const LINE_MASKS = LINES.map((l) => l.reduce((m, p) => m | (1 << p), 0));

export const EMPTY: Beads = [null, null, null, null, null, null];
export const owner = (bead: number): 1 | 2 => (bead < 3 ? 1 : 2);
export const beadsOf = (player: 1 | 2) => (player === 1 ? [0, 1, 2] : [3, 4, 5]);

export const isFree = (beads: Beads, p: number) => !beads.includes(p);

/** The line a player has completed, if any */
export function winningLine(beads: Beads, player: 1 | 2): number[] | null {
    const mine = beadsOf(player).map((b) => beads[b]);
    return LINES.find((line) => line.every((p) => mine.includes(p))) ?? null;
}

/** Points joined by a line of the board: rows, columns and the two diagonals through the centre */
export const ADJ = Array.from({ length: 9 }, (_, p) =>
    LINES.flatMap((line) => {
        const i = line.indexOf(p);
        return i < 0 ? [] : [line[i - 1], line[i + 1]].filter((q) => q !== undefined);
    }).reduce((m, q) => m | (1 << q), 0),
);

/** Still placing: the player has a bead in the tray */
const placing = (beads: Beads, player: 1 | 2) => beadsOf(player).some((b) => beads[b] === null);

/** Fair start: the center is closed to both players' first bead, as in the app (Match.isClosed) */
export const centerClosed = (beads: Beads, fair: boolean) => fair && beads.filter((p) => p !== null).length < 2;

export function canMove(beads: Beads, bead: number, to: number, fair = false) {
    if (!isFree(beads, to) || (to === 4 && centerClosed(beads, fair))) return false;
    const from = beads[bead];
    if (placing(beads, owner(bead))) return from === null;
    return from !== null && !!(ADJ[from] & (1 << to));
}

/** The bead has somewhere to go */
export const movable = (beads: Beads, bead: number, fair = false) => Array.from({ length: 9 }, (_, p) => p).some((p) => canMove(beads, bead, p, fair));

/** The player has at least one legal move */
export const hasMoves = (beads: Beads, player: 1 | 2, fair = false) => beadsOf(player).some((b) => movable(beads, b, fair));

export const apply = (beads: Beads, bead: number, to: number): Beads => beads.map((p, i) => (i === bead ? to : p));

/** Point closest to (x, y) in board fractions, if it is within the snap range */
export function nearestPoint(x: number, y: number): number | null {
    let best: number | null = null;
    let bestD = Infinity;
    for (let p = 0; p < 9; p++) {
        const [px, py] = pointXY(p);
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) {
            bestD = d;
            best = p;
        }
    }
    return bestD <= SNAP ? best : null;
}

/* ---------- Positions as bitmasks ---------- */

const ALL = 0x1ff;
const bits = (m: number) => {
    let n = 0;
    for (let x = m; x; x &= x - 1) n++;
    return n;
};
const hasLine = (m: number) => LINE_MASKS.some((l) => (m & l) === l);

/** Points held by a player */
export const maskOf = (beads: Beads, player: 1 | 2) => beadsOf(player).reduce((m, b) => (beads[b] === null ? m : m | (1 << beads[b]!)), 0);

/** A position for the repetition count: both players' points and who moves */
export const positionKey = (beads: Beads, turn: 1 | 2) => maskOf(beads, 1) | (maskOf(beads, 2) << 9) | (turn << 18);

/** Where the mover's points can go: a tray bead onto any free point, then a board bead to a free neighbour */
function nextMasks(me: number, op: number) {
    const free = ALL & ~(me | op);
    const out: number[] = [];
    for (let b = 0; b < 9; b++) {
        if (!(free & (1 << b))) continue;
        if (bits(me) < 3) out.push(me | (1 << b));
        else for (let a = 0; a < 9; a++) if (me & (1 << a) && ADJ[a] & (1 << b)) out.push((me & ~(1 << a)) | (1 << b));
    }
    return out;
}

/**
 * Solved values, from the mover's side, indexed by `me | op << 9`: n > 0 wins on the mover's nth move from here,
 * n < 0 loses (−1: already lost or can't move, −k: lost after k − 1 more moves of the opponent), 0 is a draw with
 * best play on both sides. Wins are as fast and losses as slow as possible.
 */
let solved: Int16Array | null = null;

function solve() {
    const val = new Int16Array(1 << 18);
    const states: number[] = [];
    for (let me = 0; me <= ALL; me++) {
        if (bits(me) > 3 || hasLine(me)) continue;
        for (let op = 0; op <= ALL; op++) {
            if (op & me || bits(op) > 3) continue;
            const key = me | (op << 9);
            if (hasLine(op)) val[key] = -1;
            else states.push(key);
        }
    }
    const children = states.map((key) => nextMasks(key & ALL, key >> 9).map((next) => (key >> 9) | (next << 9)));
    // A player who can't move has lost
    states.forEach((key, i) => {
        if (!children[i].length) val[key] = -1;
    });
    // Layer by layer, so every win is the fastest one and every loss the slowest
    for (let changed = true; changed; ) {
        changed = false;
        const prev = val.slice();
        states.forEach((key, i) => {
            if (prev[key]) return;
            let win = Infinity;
            let lose = 0;
            let allWin = true;
            for (const child of children[i]) {
                const v = prev[child];
                if (v < 0) win = Math.min(win, -v);
                if (v <= 0) allWin = false;
                else lose = Math.max(lose, v);
            }
            if (win < Infinity) val[key] = win;
            else if (allWin) val[key] = -(lose + 1);
            else return;
            changed = true;
        });
    }
    return val;
}

const table = () => (solved ??= solve());

/** Lines where a player has two points and the third is free: they can finish it on their next move */
function threats(me: number, op: number) {
    return LINE_MASKS.filter((l) => bits(me & l) === 2 && !(op & l)).length;
}

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

interface Option {
    move: [number, number];
    /** Value of the position after the move, for the player */
    score: number;
    /** Wins at once */
    wins: boolean;
    /** Lets the opponent win on the next move */
    blunder: boolean;
}

/** A player's moves, each scored with the solved table: higher is better for that player */
function options(beads: Beads, seen: Record<number, number>, player: 1 | 2 = 2, fair = false): Option[] {
    const val = table();
    const other = player === 1 ? 2 : 1;
    const op = maskOf(beads, other);
    const own = beadsOf(player);
    // Tray beads are all alike: try one of them
    const trayBead = own.find((b) => beads[b] === null);
    // With a fair start the table doesn't know the center is closed to the reply, so the very first bead is a draw
    // anywhere it may go (the app scores it 0 too)
    const opening = fair && beads.every((p) => p === null);
    const list: Option[] = [];
    for (const b of own) {
        if (beads[b] === null && b !== trayBead) continue;
        for (let to = 0; to < 9; to++) {
            if (!canMove(beads, b, to, fair)) continue;
            const after = apply(beads, b, to);
            const next = maskOf(after, player);
            const v = val[op | (next << 9)]; // the opponent's view of the next position
            const wins = hasLine(next);
            // Win fast, lose slow; among draws, set traps (threats) and take the centre
            let score = opening ? Math.random() * 10 : wins ? 10000 : v < 0 ? 5000 + v * 10 : v > 0 ? -5000 + v * 10 : threats(next, op) * 40 + (to === 4 ? 15 : 0) + Math.random() * 10;
            // Don't walk into a repeated position when something else is as good
            if (seen[positionKey(after, other)]) score -= 25;
            list.push({ move: [b, to], score, wins, blunder: !opening && !wins && v === 1 });
        }
    }
    return list;
}

/**
 * The CPU's move, by level. Hard plays the solved game: it never misses a win, never loses a won position, and
 * among drawing moves sets traps. Normal plays like hard a third of the time and otherwise picks any move that
 * doesn't lose at once. Easy finishes its lines and often (not always) blocks yours.
 */
export function cpuMove(beads: Beads, level: Level, seen: Record<number, number> = {}, fair = false): [number, number] {
    const list = options(beads, seen, 2, fair);
    const best = list.reduce((a, b) => (b.score > a.score ? b : a));
    if (level === "hard") return best.move;
    const win = list.find((o) => o.wins);
    const safe = list.filter((o) => !o.blunder);
    if (level === "normal") {
        if (win) return win.move;
        return Math.random() < 0.33 || !safe.length ? best.move : pick(safe).move;
    }
    if (win && Math.random() < 0.85) return win.move;
    return safe.length && Math.random() < 0.6 ? pick(safe).move : pick(list).move;
}

/** The best move for a player: what HARD plays, and what the hint button shows */
export const bestMove = (beads: Beads, player: 1 | 2, seen: Record<number, number> = {}, fair = false): [number, number] =>
    options(beads, seen, player, fair).reduce((a, b) => (b.score > a.score ? b : a)).move;

/** Who wins the starting position with perfect play (1, 2 or 0 for a draw), and in how many plies */
export function verdict(beads: Beads, turn: 1 | 2) {
    const v = table()[maskOf(beads, turn) | (maskOf(beads, turn === 1 ? 2 : 1) << 9)];
    return { winner: (v > 0 ? turn : v < 0 ? (turn === 1 ? 2 : 1) : 0) as 0 | 1 | 2, plies: Math.abs(v) };
}

/** Any legal move for a player, picked at random: played for them when their move timer runs out */
export function randomMove(beads: Beads, player: 1 | 2, fair = false): [number, number] {
    const list = beadsOf(player).flatMap((b) => Array.from({ length: 9 }, (_, to) => (canMove(beads, b, to, fair) ? [[b, to] as [number, number]] : [])).flat());
    return pick(list);
}
