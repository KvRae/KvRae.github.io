import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import { MdOutlineCode } from "react-icons/md";
import { PreviewPane } from "../ide/ui/Editor.tsx";
import type { IdeFile, PreviewContext } from "../ide/files.tsx";
import type { Device } from "../ide/devices.ts";
import type { AppId } from "../ide/apps.ts";
import { AppIconSmall } from "../ide/ui/RunConfigMenu.tsx";
import { coverRadius, shapeKeyframes } from "../utils/shapeReveal.ts";
import { unlock } from "../utils/achievements.ts";

/** FitDevice's padding around the device (p-4): the stage is cropped to the device frame */
const PAD = 16;
const MARGIN = 12;
const TITLE_H = 36;
/** The Profile's navigation: a rail on the left from 1024px, a bottom bar below */
const RAIL_W = 96;
const BOTTOM_BAR_H = 80;
const RAIL_QUERY = "(min-width: 1024px)";

/** The device frame's natural size until it's measured (PhoneMockup's frames) */
function estimate(device: Device) {
    if (device.id === "tablet") return { w: 620, h: 436 };
    if (device.id === "foldable") return localStorage.getItem("kvrae-folded") === "1" ? { w: 248, h: 578 } : { w: 440, h: 542 };
    return { w: 280, h: 622 };
}

type Corner = "tl" | "tr" | "bl" | "br";

/** Plain names for the title bar */
const APP_NAMES: Record<AppId, string> = {
    kvrae: "My portfolio app",
    hisn: "Hisn Al-Basar",
    beadsleads: "BeadsLeads",
    easykitchen: "Easy Kitchen",
    slikoo: "Slikoo",
    mine: "MINE",
    ainaa: "Ainan Salsabila",
};

interface PipWindowProps {
    app: AppId;
    device: Device;
    launchKey: number;
    /** A file the emulator can show (for the portfolio app, the screen it was on) */
    file: IdeFile;
    ctx: PreviewContext;
    onRunApp: (id: AppId) => void;
    onShowCode: (fileId: string) => void;
    onBackToIde: () => void;
    onClose: () => void;
    /** The Profile's page area (below the toolbar), to stay inside */
    area: () => DOMRect | null;
}

/**
 * Picture-in-picture: in the Profile view, the app running on the emulator keeps running in a small floating window
 * (an M3 container with a title bar: the app's name, Back to IDE and close). The emulator (PreviewPane) renders at
 * its natural size and is scaled down, cropped to the device frame. Drag it by the title bar; on release it snaps to
 * the nearest corner, inside the page and clear of the Profile's rail or bottom bar. It opens from the bottom-right
 * corner in a turning cookie shape. Position is a transform written while dragging, not a re-render per move.
 */
export default function PipWindow({ app, device, launchKey, file, ctx, onRunApp, onShowCode, onBackToIde, onClose, area }: PipWindowProps) {
    const winRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const [frame, setFrame] = useState(() => estimate(device));
    const [viewport, setViewport] = useState(() => ({ w: innerWidth, h: innerHeight }));
    const corner = useRef<Corner>("br");
    useEffect(() => unlock("pip"), []);
    const pos = useRef({ x: 0, y: 0 });

    // The real frame size once the device is on screen (offsetWidth ignores the scale), and again if it changes
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const measure = () => {
            const el = stage.querySelector<HTMLElement>(".device-frame");
            if (el?.offsetWidth) setFrame((f) => (f.w === el.offsetWidth && f.h === el.offsetHeight ? f : { w: el.offsetWidth, h: el.offsetHeight }));
        };
        const ro = new ResizeObserver(measure);
        const watch = () => {
            const el = stage.querySelector(".device-frame");
            if (el) ro.observe(el);
        };
        watch();
        const mo = new MutationObserver(() => {
            watch();
            measure();
        });
        mo.observe(stage, { childList: true, subtree: true });
        measure();
        return () => {
            ro.disconnect();
            mo.disconnect();
        };
    }, []);

    useEffect(() => {
        const onResize = () => setViewport({ w: innerWidth, h: innerHeight });
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    // About 200px wide for a phone, a little wider for the landscape tablet; smaller on narrow or short screens
    const wide = frame.w > frame.h;
    const room = area();
    const roomH = (room?.height ?? viewport.h) - (viewport.w < 1024 ? BOTTOM_BAR_H : 0) - 2 * MARGIN - TITLE_H;
    const scale = Math.min((wide ? 280 : 200) / frame.w, (viewport.w * 0.42) / frame.w, (roomH * 0.6) / frame.h);
    const width = Math.round(frame.w * scale);
    const height = Math.round(frame.h * scale) + TITLE_H;

    /** The free area: the page below the toolbar, minus the rail (desktop) or the bottom bar (smaller screens) */
    const bounds = useCallback(() => {
        const r = area() ?? new DOMRect(0, 0, innerWidth, innerHeight);
        const rail = matchMedia(RAIL_QUERY).matches;
        return {
            left: r.left + (rail ? RAIL_W : 0) + MARGIN,
            top: r.top + MARGIN,
            right: r.right - MARGIN,
            bottom: r.bottom - (rail ? 0 : BOTTOM_BAR_H) - MARGIN,
        };
    }, [area]);

    const cornerPos = useCallback(
        (c: Corner) => {
            const b = bounds();
            return { x: c[1] === "l" ? b.left : Math.max(b.left, b.right - width), y: c[0] === "t" ? b.top : Math.max(b.top, b.bottom - height) };
        },
        [bounds, width, height]
    );

    const place = useCallback((x: number, y: number, animate: boolean) => {
        const el = winRef.current;
        if (!el) return;
        pos.current = { x, y };
        el.style.transition = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "transform 380ms cubic-bezier(0.34, 1.3, 0.64, 1)" : "";
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }, []);

    // Stay in the current corner whenever the size or the screen changes
    useLayoutEffect(() => {
        const { x, y } = cornerPos(corner.current);
        place(x, y, false);
    }, [cornerPos, place, viewport]);

    // Opening: a cookie shape grows from the bottom-right corner while the window rises in
    useLayoutEffect(() => {
        const el = bodyRef.current;
        if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const clip = el.animate(shapeKeyframes({ shape: "cookie9", x: w, y: h, from: 0, to: coverRadius("cookie9", w, h, w, h), turn: 90 }), {
            duration: 620,
            easing: "cubic-bezier(0.2, 0, 0, 1)",
        });
        const lift = el.animate([{ transform: "translate(24px, 24px) scale(0.92)", opacity: 0.4 }, { transform: "none", opacity: 1 }], {
            duration: 520,
            easing: "cubic-bezier(0.34, 1.3, 0.64, 1)",
        });
        return () => {
            clip.cancel();
            lift.cancel();
        };
    }, []);

    // Dragging by the title bar; on release, snap to the nearest corner
    const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
    const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || (e.target as Element).closest("button")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y };
        winRef.current?.setAttribute("data-dragging", "");
    };
    const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const b = bounds();
        const x = Math.min(Math.max(e.clientX - d.dx, b.left), Math.max(b.left, b.right - width));
        const y = Math.min(Math.max(e.clientY - d.dy, b.top), Math.max(b.top, b.bottom - height));
        place(x, y, false);
    };
    const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        drag.current = null;
        winRef.current?.removeAttribute("data-dragging");
        const b = bounds();
        const { x, y } = pos.current;
        const left = x + width / 2 < (b.left + b.right) / 2;
        const top = y + height / 2 < (b.top + b.bottom) / 2;
        corner.current = `${top ? "t" : "b"}${left ? "l" : "r"}`;
        const to = cornerPos(corner.current);
        place(to.x, to.y, true);
    };

    const name = APP_NAMES[app];
    // Themed like the page underneath (the Profile's own light/dark choice)
    const theme = localStorage.getItem("kvrae-overview-theme") === "light" ? "m3-light" : "m3-dark";

    return (
        <div ref={winRef} className={`egg2-pip fixed left-0 top-0 z-[45] ${theme}`} style={{ width }} role="dialog" aria-label={`${name}, still running`}>
            <div ref={bodyRef} className="overflow-hidden rounded-[24px] bg-surface-container-high text-on-surface shadow-[0_8px_24px_rgba(0,0,0,0.35),0_2px_6px_rgba(0,0,0,0.25)]">
                <div
                    className="egg2-pip-bar flex cursor-grab touch-none select-none items-center gap-1.5 pl-3 pr-1 active:cursor-grabbing"
                    style={{ height: TITLE_H }}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                >
                    <AppIconSmall id={app} className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{name}</span>
                    <button
                        type="button"
                        onClick={onBackToIde}
                        className="m3-state inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-primary-container px-2.5 text-[12px] font-semibold text-on-primary-container"
                        title="Back to the developer view, where this app runs"
                    >
                        <MdOutlineCode size={14} aria-hidden /> Back to IDE
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="m3-state grid h-7 w-7 shrink-0 place-items-center rounded-full text-on-surface-variant"
                        aria-label="Hide this window"
                        title="Hide this window (the app keeps running)"
                    >
                        <FiX size={15} aria-hidden />
                    </button>
                </div>
                {/* The emulator at its own size, scaled down and cropped to the device */}
                <div className="relative overflow-hidden" style={{ height: height - TITLE_H }}>
                    <div
                        ref={stageRef}
                        className="egg2-pip-stage absolute left-0 top-0 origin-top-left"
                        style={{ width: frame.w + 2 * PAD, height: frame.h + 2 * PAD, transform: `scale(${scale}) translate(${-PAD}px, ${-PAD}px)` }}
                    >
                        <PreviewPane file={file} ctx={ctx} launchKey={launchKey} device={device} runningApp={app} onRunApp={onRunApp} onShowCode={onShowCode} />
                    </div>
                </div>
            </div>
        </div>
    );
}
