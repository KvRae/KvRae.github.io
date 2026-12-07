import { screenScale } from "../../../utils/screenScale.ts";
import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import { MdNavigation, MdPerson } from "react-icons/md";
import { FLOORS, MAP_H, MAP_W, OUTDOOR, OUTLINES, POIS, type Poi, poiColor, poiIcon } from "./data.ts";
import { dotsOn, type Pt } from "./route.ts";
import { clampZoom } from "./state.ts";
import { S } from "./strings.ts";

/** The plan is drawn a little smaller in 3D, so its tilted corners fit */
const BASE_3D = 0.95;
/** 2D looks straight down: a bit smaller, as the turned plan takes more room */
const BASE_2D = 0.88;
const WALL_LAYERS = 6;
const WALL_STEP = 2.1;
/** Gap between floors in the 3D stack, in plan pixels */
const FLOOR_GAP = 56;
const EASE = "700ms cubic-bezier(0.2, 0, 0, 1)";
const rad = (d: number) => (d * Math.PI) / 180;

const pct = (x: number, y: number): CSSProperties => ({ left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` });

export interface Camera {
    zoom: number;
    bearing: number;
    tilt: number;
}

interface Props {
    floor: number;
    mode: "3d" | "2d";
    camera: Camera;
    onCamera: (patch: Partial<Camera>) => void;
    /** The place whose sheet is open (green, as in the demo) */
    selected?: string | null;
    /** The route's destination (blue) */
    destination?: string | null;
    path?: Pt[] | null;
    /** Live navigation: dots behind you are gone */
    progress?: number;
    user?: { x: number; y: number; heading?: number } | null;
    /** Live navigation shows a direction arrow instead of the avatar */
    navigating?: boolean;
    recenter: number;
    /** A point to bring to the middle (the selected place, or you while navigating) */
    focus?: [number, number] | null;
    /** Follow the focus closely (live navigation) */
    follow?: boolean;
    /** Shift the plan right of a side panel on wide screens */
    offsetLeft?: number;
    /** Lift the plan above a bottom sheet on phones */
    offsetTop?: number;
    onPoi?: (id: string) => void;
    onBackground?: () => void;
    /** A tap on your own marker */
    onUser?: () => void;
    /** The map was dragged by hand (it lets go of a focus) */
    onPan?: () => void;
}

function doorLine(p: Poi) {
    const [dx, dy] = p.door;
    const horizontal = dy === p.y || dy === p.y + p.h;
    return horizontal ? { x1: dx - 5, y1: dy, x2: dx + 5, y2: dy } : { x1: dx, y1: dy - 5, x2: dx, y2: dy + 5 };
}

type Gesture =
    | { kind: "pan"; x: number; y: number; px: number; py: number }
    | { kind: "turn"; x: number; y: number; bearing: number; tilt: number }
    | { kind: "pinch"; dist: number; angle: number; zoom: number; bearing: number };

/**
 * The floor plan, drawn like the demo's Filament scene: dark floor, grey rooms, black walls, red place markers.
 * A camera turns, tilts and zooms it; walls are stacked layers lifted in 3D, the other floors show as outlines
 * above and below, and a new floor slides in from where it sits in the stack.
 * Drag pans; pinch or scroll zooms; twist, Shift-drag or right-drag turns (and tilts in 3D); double-click zooms in.
 */
export default function MapView(props: Props) {
    const { floor, mode, camera, onCamera, selected, destination, path, progress = 0, user, navigating, recenter, focus, follow, offsetLeft = 0, offsetTop = 0, onPoi, onBackground, onUser, onPan } = props;
    const is3d = mode === "3d";
    const tilt = is3d ? camera.tilt : 0;
    const scale = (is3d ? BASE_3D : BASE_2D) * camera.zoom;
    const transform = `rotateX(${tilt}deg) rotateZ(${camera.bearing}deg) scale(${scale})`;
    /** Markers stand up: the camera's turn and tilt undone, so they face you; they grow less than the plan */
    const stand = `rotateZ(${-camera.bearing}deg) rotateX(${-tilt}deg) scale(${Math.max(0.6, 1 / Math.sqrt(scale))})`;

    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [gesturing, setGesturing] = useState(false);
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    const gesture = useRef<Gesture | null>(null);
    const moved = useRef(false);
    const root = useRef<HTMLDivElement>(null);
    const plane = useRef<HTMLDivElement>(null);
    const cam = useRef({ camera, onCamera });
    useEffect(() => {
        cam.current = { camera, onCamera };
    });

    // A new floor slides in from its place in the stack: from above when going up, from below when going down
    const [shown, setShown] = useState({ floor, from: 0 });
    if (shown.floor !== floor) setShown({ floor, from: floor > shown.floor ? FLOOR_GAP : -FLOOR_GAP });

    // Zooming or turning without a focus keeps the middle of the screen where it is
    const [prevCam, setPrevCam] = useState({ zoom: camera.zoom, bearing: camera.bearing });
    if (prevCam.zoom !== camera.zoom || prevCam.bearing !== camera.bearing) {
        const k = camera.zoom / prevCam.zoom;
        const a = rad(camera.bearing - prevCam.bearing);
        setPan((p) => ({ x: (p.x * Math.cos(a) - p.y * Math.sin(a)) * k, y: (p.x * Math.sin(a) + p.y * Math.cos(a)) * k }));
        setPrevCam({ zoom: camera.zoom, bearing: camera.bearing });
    }

    // Bring the focus to the middle: its offset from the plan's centre, turned, tilted and scaled like the plan
    // (perspective left out). Without a focus, a new floor or a recentre puts the plan back in the middle.
    const [fx, fy] = focus ?? [NaN, NaN];
    const hasFocus = !Number.isNaN(fx);
    const focusDeps = hasFocus ? [camera.bearing, scale, tilt] : [0, 0, 0];
    useEffect(() => {
        if (!hasFocus) return setPan({ x: 0, y: 0 });
        const k = (plane.current?.offsetWidth ?? MAP_W) / MAP_W;
        const [u, v] = [(fx - MAP_W / 2) * k, (fy - MAP_H / 2) * k];
        const a = rad(camera.bearing);
        const [ru, rv] = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
        setPan({ x: -ru * scale, y: -rv * Math.cos(rad(tilt)) * scale });
        // Camera changes only matter while there is a focus to keep in the middle
    }, [floor, recenter, fx, fy, hasFocus, ...focusDeps]); // eslint-disable-line react-hooks/exhaustive-deps

    // Scroll to zoom (a non-passive listener, so the page doesn't scroll too)
    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            const { camera: c, onCamera: set } = cam.current;
            set({ zoom: clampZoom(c.zoom * Math.exp(-e.deltaY * 0.0015)) });
        };
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
    }, []);

    const startGesture = (shift: boolean, button: number) => {
        const pts = [...pointers.current.values()];
        if (pts.length >= 2) {
            const [a, b] = pts;
            gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, angle: Math.atan2(b.y - a.y, b.x - a.x), zoom: camera.zoom, bearing: camera.bearing };
        } else if (pts.length === 1) {
            const [p] = pts;
            gesture.current = shift || button === 2 ? { kind: "turn", x: p.x, y: p.y, bearing: camera.bearing, tilt: camera.tilt } : { kind: "pan", x: p.x, y: p.y, px: pan.x, py: pan.y };
        } else gesture.current = null;
    };

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.current.size === 1) moved.current = false;
        startGesture(e.shiftKey, e.button);
    };
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const g = gesture.current;
        if (!g) return;
        if (g.kind === "pinch") {
            const [a, b] = [...pointers.current.values()];
            const turn = ((Math.atan2(b.y - a.y, b.x - a.x) - g.angle) * 180) / Math.PI;
            onCamera({ zoom: clampZoom((g.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist), bearing: g.bearing + turn });
            moved.current = true;
            return;
        }
        // The phone's own pixels, when the emulator is zoomed to fit
        const scale = screenScale(e.currentTarget);
        const [dx, dy] = [(e.clientX - g.x) / scale, (e.clientY - g.y) / scale];
        if (!moved.current && Math.hypot(dx, dy) < 5) return;
        if (!moved.current) {
            e.currentTarget.setPointerCapture(e.pointerId);
            setGesturing(true);
            if (g.kind === "pan") onPan?.();
        }
        moved.current = true;
        if (g.kind === "turn") onCamera({ bearing: g.bearing + dx * 0.5, ...(is3d ? { tilt: Math.max(15, Math.min(70, g.tilt - dy * 0.3)) } : {}) });
        else {
            const limit = 180 * camera.zoom;
            setPan({ x: Math.max(-limit, Math.min(limit, g.px + dx)), y: Math.max(-limit * 1.3, Math.min(limit * 1.3, g.py + dy)) });
        }
    };
    const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
        pointers.current.delete(e.pointerId);
        startGesture(false, 0);
        if (pointers.current.size === 0) setGesturing(false);
    };

    const rooms = POIS.filter((p) => p.floor === floor);
    const indoor = rooms.filter((r) => !OUTDOOR.has(r.id));
    const outline = OUTLINES[floor];
    const dots = path ? dotsOn(path, floor, 7, progress) : [];
    const end = path?.[path.length - 1];
    const smooth = gesturing ? "none" : follow ? "transform 450ms linear" : `transform ${EASE}`;

    const wall = (i: number, top: boolean) => (
        <svg
            key={i}
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
            style={{ transform: `translateZ(${is3d ? i * WALL_STEP : 0}px)`, transition: `transform ${EASE}` }}
        >
            <g fill="none" style={{ stroke: top ? "var(--mine-wall)" : "var(--mine-wall-side)" }} strokeWidth={top ? 2 : 2.4} strokeLinejoin="round">
                <rect x={outline.x} y={outline.y} width={outline.w} height={outline.h} strokeWidth={top ? 3 : 3.4} />
                {indoor.map((r) => (
                    <rect key={r.id} x={r.x} y={r.y} width={r.w} height={r.h} />
                ))}
            </g>
            {/* Door openings */}
            <g style={{ stroke: "var(--mine-floor)" }} strokeWidth={3}>
                {rooms.map((r) => (
                    <line key={r.id} {...doorLine(r)} />
                ))}
            </g>
        </svg>
    );

    // The other floors of the building, as outlines where they sit in the stack (3D only)
    const ghosts = is3d
        ? FLOORS.filter((f) => f !== floor).map((f) => (
              <svg
                  key={f}
                  viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                  className="pointer-events-none absolute inset-0 size-full overflow-visible"
                  style={{ transform: `translateZ(${(f - floor) * FLOOR_GAP}px)`, opacity: f > floor ? 0.1 : 0.28, transition: `transform ${EASE}` }}
              >
                  <g fill="none" style={{ stroke: "var(--mine-ghost)" }} strokeWidth={1.4}>
                      <rect x={OUTLINES[f].x} y={OUTLINES[f].y} width={OUTLINES[f].w} height={OUTLINES[f].h} strokeWidth={2.2} />
                      {POIS.filter((p) => p.floor === f).map((r) => (
                          <rect key={r.id} x={r.x} y={r.y} width={r.w} height={r.h} />
                      ))}
                  </g>
              </svg>
          ))
        : null;

    return (
        <div
            ref={root}
            className="absolute inset-0 touch-none select-none overflow-hidden"
            style={{ background: "var(--mine-ground)", perspective: "560px", containerType: "size" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={() => onCamera({ zoom: clampZoom(camera.zoom * 1.5) })}
            onClick={() => {
                if (!moved.current) onBackground?.();
            }}
        >
            <div className="absolute inset-0 flex items-center justify-center pb-[60px] pt-[64px]" style={{ transform: `translate(${pan.x + offsetLeft / 2}px, ${pan.y + offsetTop}px)`, transition: smooth }}>
                <div
                    ref={plane}
                    className="relative"
                    style={{
                        width: `min(86cqw, calc((100cqh - 136px) * ${MAP_W / MAP_H}), ${MAP_W * 1.9}px)`,
                        aspectRatio: `${MAP_W} / ${MAP_H}`,
                        transformStyle: "preserve-3d",
                        transform,
                        transition: smooth,
                    }}
                >
                    {ghosts}
                    <div key={floor} className="mine-floor-in absolute inset-0" style={{ transformStyle: "preserve-3d", "--from": `${shown.from}px` } as CSSProperties}>
                        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 size-full overflow-visible">
                            <rect x={outline.x} y={outline.y} width={outline.w} height={outline.h} style={{ fill: "var(--mine-floor)" }} />
                            {rooms.map((r) => (
                                <rect
                                    key={r.id}
                                    x={r.x}
                                    y={r.y}
                                    width={r.w}
                                    height={r.h}
                                    className="transition-[fill] duration-500"
                                    style={{
                                        fill: r.id === selected ? "var(--mine-selected)" : r.id === destination ? "var(--mine-dest)" : OUTDOOR.has(r.id) ? "var(--mine-outdoor)" : r.category === "Elevator" ? "var(--mine-room-alt)" : "var(--mine-room)",
                                    }}
                                    rx={OUTDOOR.has(r.id) ? 8 : 0}
                                    strokeDasharray={OUTDOOR.has(r.id) ? "3 3" : undefined}
                                    strokeWidth={OUTDOOR.has(r.id) ? 1 : 0}
                                    stroke="currentColor"
                                    color="var(--mine-wall-side)"
                                />
                            ))}
                            {dots.map((d, i) => (
                                <circle key={d.s} cx={d.x} cy={d.y} r={2.1} className="mine-dot" style={{ fill: "var(--mine-path)", animationDelay: `${Math.min(i, 40) * 18}ms` }} />
                            ))}
                            {end && end.floor === floor && (progress === 0 || dots.length > 0) && <circle cx={end.x} cy={end.y} r={3} className="mine-dot" style={{ fill: "var(--color-tertiary)" }} />}
                            {user && (
                                <g transform={`translate(${user.x} ${user.y})`}>
                                    <circle r={9} className="mine-pulse" style={{ fill: "var(--mine-path)" }} />
                                    <circle r={4.5} style={{ fill: "var(--mine-path)", opacity: 0.25 }} />
                                </g>
                            )}
                        </svg>
                        {Array.from({ length: WALL_LAYERS }, (_, i) => wall(i + 1, i === WALL_LAYERS - 1))}

                        {rooms.map((r) => {
                            const Icon = poiIcon(r);
                            const active = r.id === selected || r.id === destination;
                            // Big rooms are labelled from the start, small ones once you zoom in
                            const label = active || camera.zoom >= 1.6 || (r.w * r.h >= 3000 && camera.zoom >= 0.95);
                            return (
                                <div
                                    key={r.id}
                                    className="absolute size-0"
                                    style={{ ...pct(r.x + r.w / 2, r.y + r.h / 2), transformStyle: "preserve-3d", transform: `translateZ(${is3d ? WALL_LAYERS * WALL_STEP : 0}px) ${stand}`, transition: smooth }}
                                >
                                    <button
                                        type="button"
                                        aria-label={r.name}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!moved.current) onPoi?.(r.id);
                                        }}
                                        className={`absolute left-0 flex -translate-x-1/2 flex-col items-center ${is3d ? "bottom-0" : "bottom-0 translate-y-1/2"}`}
                                    >
                                        <span
                                            className={`flex items-center justify-center rounded-full text-white shadow-[0_1px_3px_rgba(0,0,0,0.45)] ring-[1.5px] ring-white/90 transition-transform duration-300 ${active ? "size-[20px] scale-110" : "size-[14px] hover:scale-125"}`}
                                            style={{ background: poiColor(r) }}
                                        >
                                            <Icon className={active ? "text-[12px]" : "text-[8.5px]"} />
                                        </span>
                                    </button>
                                    {label && (
                                        <span
                                            className={`ek-fade-in pointer-events-none absolute left-0 max-w-[84px] -translate-x-1/2 truncate whitespace-nowrap rounded-full text-center leading-[13px] ${
                                                active ? "bg-inverse-surface px-2 py-0.5 text-[10px] font-semibold text-inverse-on-surface shadow" : "px-1 text-[9px] font-medium text-on-surface [text-shadow:0_0_3px_var(--mine-room),0_0_2px_var(--mine-room)]"
                                            } ${is3d ? (active ? "bottom-[24px]" : "bottom-[16px]") : active ? "bottom-[14px]" : "-bottom-[18px]"}`}
                                        >
                                            {r.name}
                                        </span>
                                    )}
                                </div>
                            );
                        })}

                        {user && (
                            <div
                                className="pointer-events-none absolute size-0"
                                style={{ ...pct(user.x, user.y), transformStyle: "preserve-3d", transform: `translateZ(${is3d ? 4 : 0}px) ${stand}`, transition: `${smooth}, left 120ms linear, top 120ms linear` }}
                            >
                                {/* Your marker can be tapped to bring you to the middle */}
                                {!navigating && (
                                    <button
                                        type="button"
                                        aria-label={S.locate}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!moved.current) onUser?.();
                                        }}
                                        className={`pointer-events-auto absolute left-0 z-10 size-[30px] -translate-x-1/2 rounded-full ${is3d ? "-bottom-[4px]" : "-bottom-[15px]"}`}
                                    />
                                )}
                                {navigating ? (
                                    <span className={`absolute left-0 flex size-[26px] -translate-x-1/2 items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${is3d ? "bottom-0" : "-bottom-[13px]"}`}>
                                        <MdNavigation className="text-[18px] text-[color:var(--mine-path)] transition-transform duration-300" style={{ transform: `rotate(${(user.heading ?? 0) + camera.bearing}deg)` }} />
                                    </span>
                                ) : (
                                    <span className={`absolute left-0 flex size-[22px] -translate-x-1/2 items-center justify-center rounded-full border-2 border-white text-white shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${is3d ? "bottom-0" : "-bottom-[11px]"}`} style={{ background: "var(--mine-path)" }}>
                                        <MdPerson className="text-[15px]" />
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
