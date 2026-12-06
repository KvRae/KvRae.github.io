import { center, FLOOR_COST, FLOORS, GRAPHS, ME, METERS_PER_UNIT, POI_BY_ID } from "./data.ts";
import { S } from "./strings.ts";

/** A point of a route, on a floor */
export interface Pt {
    x: number;
    y: number;
    floor: number;
}

interface Endpoint {
    floor: number;
    at: [number, number];
    door: [number, number];
}

/** "me" is the sample position; anything else is a place id */
export function endpoint(id: string): Endpoint {
    if (id === "me") return ME;
    const p = POI_BY_ID[id];
    return { floor: p.floor, at: center(p), door: p.door };
}

const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const key = (floor: number, name: string) => `${floor}:${name}`;

/** Nearest point of the floor's corridors to `p`, and the corridor it lies on */
function project(p: [number, number], floor: number) {
    const { nodes, edges } = GRAPHS[floor];
    let best = { at: p, edge: edges[0], d: Infinity };
    for (const edge of edges) {
        const [a, b] = [nodes[edge[0]], nodes[edge[1]]];
        const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy)));
        const at: [number, number] = [a[0] + vx * t, a[1] + vy * t];
        const d = dist(p, at);
        if (d < best.d) best = { at, edge, d };
    }
    return best;
}

/**
 * Shortest path between two places with A*, like the engine's path finder: corridors on every floor, linked by
 * the elevator. Each end walks from the room's centre to its door, then to the nearest corridor.
 */
export function findPath(fromId: string, toId: string): Pt[] {
    const from = endpoint(fromId);
    const to = endpoint(toId);

    // Graph: corridor nodes of every floor, the elevator between floors, plus each end's door and corridor point
    const pos = new Map<string, Pt>();
    const adj = new Map<string, { to: string; cost: number }[]>();
    const link = (a: string, b: string, cost?: number) => {
        const c = cost ?? dist([pos.get(a)!.x, pos.get(a)!.y], [pos.get(b)!.x, pos.get(b)!.y]);
        adj.set(a, [...(adj.get(a) ?? []), { to: b, cost: c }]);
        adj.set(b, [...(adj.get(b) ?? []), { to: a, cost: c }]);
    };
    for (const floor of FLOORS) {
        for (const [name, [x, y]] of Object.entries(GRAPHS[floor].nodes)) pos.set(key(floor, name), { x, y, floor });
        for (const [a, b] of GRAPHS[floor].edges) link(key(floor, a), key(floor, b));
        if (floor > 0) link(key(floor - 1, "lift"), key(floor, "lift"), FLOOR_COST);
    }
    const attach = (end: Endpoint, tag: string) => {
        const { at, edge } = project(end.door, end.floor);
        const [c, d, p] = [`${tag}:center`, `${tag}:door`, `${tag}:corridor`];
        pos.set(c, { x: end.at[0], y: end.at[1], floor: end.floor });
        pos.set(d, { x: end.door[0], y: end.door[1], floor: end.floor });
        pos.set(p, { x: at[0], y: at[1], floor: end.floor });
        link(c, d);
        link(d, p);
        link(p, key(end.floor, edge[0]));
        link(p, key(end.floor, edge[1]));
        return c;
    };
    const start = attach(from, "from");
    const goal = attach(to, "to");
    // Both ends on the same corridor: let them meet directly rather than through a node
    if (from.floor === to.floor && project(from.door, from.floor).edge === project(to.door, to.floor).edge) link("from:corridor", "to:corridor");

    const goalPt = pos.get(goal)!;
    const h = (n: string) => {
        const p = pos.get(n)!;
        return dist([p.x, p.y], [goalPt.x, goalPt.y]) + Math.abs(p.floor - goalPt.floor) * FLOOR_COST;
    };
    const g = new Map<string, number>([[start, 0]]);
    const came = new Map<string, string>();
    const open = new Set([start]);
    while (open.size) {
        let current = "";
        let bestF = Infinity;
        for (const n of open) {
            const f = g.get(n)! + h(n);
            if (f < bestF) [bestF, current] = [f, n];
        }
        if (current === goal) break;
        open.delete(current);
        for (const { to: next, cost } of adj.get(current) ?? []) {
            const tentative = g.get(current)! + cost;
            if (tentative < (g.get(next) ?? Infinity)) {
                came.set(next, current);
                g.set(next, tentative);
                open.add(next);
            }
        }
    }

    const path: Pt[] = [];
    for (let n: string | undefined = goal; n; n = came.get(n)) path.unshift(pos.get(n)!);
    // Drop points in the middle of a straight line, so turns are real turns
    return path.filter((p, i) => {
        if (i === 0 || i === path.length - 1) return true;
        const [a, b] = [path[i - 1], path[i + 1]];
        if (a.floor !== p.floor || b.floor !== p.floor) return true;
        if ((a.x === p.x && a.y === p.y) || (b.x === p.x && b.y === p.y)) return false;
        return Math.abs((p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x)) > 0.01;
    });
}

const segLength = (a: Pt, b: Pt) => (a.floor !== b.floor ? Math.abs(a.floor - b.floor) * FLOOR_COST : Math.hypot(a.x - b.x, a.y - b.y));

export function pathLength(path: Pt[]) {
    let total = 0;
    for (let i = 1; i < path.length; i++) total += segLength(path[i - 1], path[i]);
    return total;
}

/** Walking figures shown in the Destinations sheet: about 1 m/s indoors, 0.7 m a step */
export function metrics(path: Pt[]) {
    const meters = Math.round(pathLength(path) * METERS_PER_UNIT);
    const floors = path.some((p, i) => i > 0 && p.floor !== path[i - 1].floor);
    return { meters, steps: Math.round(meters / 0.7), minutes: Math.max(1, Math.round((meters + (floors ? 30 : 0)) / 60)) };
}

/** Where you are after walking `s` units along the path, and which way you face (degrees, 0 = up) */
export function positionAt(path: Pt[], s: number): Pt & { heading: number } {
    let walked = 0;
    let heading = 0;
    for (let i = 1; i < path.length; i++) {
        const [a, b] = [path[i - 1], path[i]];
        const len = segLength(a, b);
        // In the elevator you keep facing the way you came in
        if (a.floor === b.floor && len) heading = (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI;
        if (walked + len >= s || i === path.length - 1) {
            const t = len ? Math.min(1, Math.max(0, (s - walked) / len)) : 1;
            if (a.floor !== b.floor) return { x: a.x, y: a.y, floor: t < 0.5 ? a.floor : b.floor, heading };
            return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, floor: a.floor, heading };
        }
        walked += len;
    }
    const last = path[path.length - 1];
    return { ...last, heading };
}

export type Maneuver = "left" | "right" | "elevator" | "arrive";

export interface Step {
    /** Distance along the path where it happens, in map units */
    at: number;
    kind: Maneuver;
    text: string;
}

/** Turn-by-turn instructions for live navigation */
export function instructions(path: Pt[], toName: string): Step[] {
    const steps: Step[] = [];
    let walked = 0;
    for (let i = 1; i < path.length - 1; i++) {
        const [a, p, b] = [path[i - 1], path[i], path[i + 1]];
        walked += segLength(a, p);
        if (p.floor !== b.floor) {
            if (a.floor === p.floor) steps.push({ at: walked, kind: "elevator", text: S.takeElevator(b.floor) });
            continue;
        }
        if (a.floor !== p.floor) continue;
        const [v1x, v1y, v2x, v2y] = [p.x - a.x, p.y - a.y, b.x - p.x, b.y - p.y];
        const angle = Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y);
        if (Math.abs(angle) < Math.PI / 6) continue;
        // The y axis points down, so a positive cross product is a right turn
        steps.push({ at: walked, kind: angle > 0 ? "right" : "left", text: angle > 0 ? S.turnRight : S.turnLeft });
    }
    steps.push({ at: pathLength(path), kind: "arrive", text: S.arriveAt(toName) });
    return steps;
}

/** Dots along the path on one floor, every `gap` units, as the demo draws its route */
export function dotsOn(path: Pt[], floor: number, gap = 7, from = 0): { x: number; y: number; s: number }[] {
    const dots: { x: number; y: number; s: number }[] = [];
    let walked = 0;
    let next = Math.ceil(from / gap) * gap;
    for (let i = 1; i < path.length; i++) {
        const [a, b] = [path[i - 1], path[i]];
        const len = segLength(a, b);
        if (a.floor === floor && b.floor === floor) {
            while (next <= walked + len) {
                const t = len ? (next - walked) / len : 0;
                dots.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: next });
                next += gap;
            }
        } else next = Math.max(next, Math.ceil((walked + len) / gap) * gap);
        walked += len;
    }
    return dots;
}

export const placeName = (id: string) => (id === "me" ? S.yourLocation : POI_BY_ID[id].name);
