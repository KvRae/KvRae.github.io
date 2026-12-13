import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiChevronRight } from "react-icons/fi";

/** One entry of the code editor's right-click menu; an entry with `children` opens a submenu */
export interface MenuEntry {
    label: string;
    shortcut?: string;
    action?: () => void;
    children?: MenuEntry[];
    /** Draws a separator above the entry */
    separator?: boolean;
}

interface CodeContextMenuProps {
    /** Where it opened, relative to the positioned container it renders in */
    x: number;
    y: number;
    /** Size of that container: the menu flips to stay inside it */
    bounds: { width: number; height: number };
    items: MenuEntry[];
    onClose: () => void;
}

/**
 * The code editor's context menu, in the IDE's look. Keyboard: arrows move, Right/Enter opens a submenu,
 * Left closes it, Enter/Space runs an entry, Esc closes. A click outside, a scroll or a resize closes it too.
 */
export default function CodeContextMenu({ x, y, bounds, items, onClose }: CodeContextMenuProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const subRef = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const [sub, setSub] = useState<number | null>(null);
    const [subActive, setSubActive] = useState<number | null>(null);
    const [pos, setPos] = useState({ left: x, top: y, ready: false });
    const [subPos, setSubPos] = useState<{ left: boolean; top: number }>({ left: false, top: 0 });

    // Flip left/up when the menu would leave the container
    useLayoutEffect(() => {
        const m = menuRef.current;
        if (!m) return;
        const w = m.offsetWidth;
        const h = m.offsetHeight;
        const left = x + w > bounds.width ? Math.max(4, x - w) : x;
        const top = y + h > bounds.height ? Math.max(4, Math.min(y - h, bounds.height - h - 4)) : y;
        setPos({ left, top, ready: true });
    }, [x, y, bounds.width, bounds.height]);

    // The submenu opens on the side with room, nudged up if it would run off the bottom
    useLayoutEffect(() => {
        const s = subRef.current;
        const m = menuRef.current;
        if (sub === null || !s || !m) return;
        const row = m.querySelector<HTMLElement>(`[data-index="${sub}"]`);
        const top = (row?.offsetTop ?? 0) - 4;
        const left = pos.left + m.offsetWidth + s.offsetWidth > bounds.width;
        const up = Math.max(0, pos.top + top + s.offsetHeight - (bounds.height - 4));
        setSubPos({ left, top: top - up });
    }, [sub, pos.left, pos.top, bounds.width, bounds.height]);

    useEffect(() => {
        menuRef.current?.focus();
        const outside = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) onClose();
        };
        const close = () => onClose();
        document.addEventListener("pointerdown", outside, true);
        window.addEventListener("resize", close);
        window.addEventListener("blur", close);
        return () => {
            document.removeEventListener("pointerdown", outside, true);
            window.removeEventListener("resize", close);
            window.removeEventListener("blur", close);
        };
    }, [onClose]);

    const run = (entry: MenuEntry) => {
        if (entry.children) return;
        onClose();
        entry.action?.();
    };

    const openSub = (i: number, focusFirst: boolean) => {
        setSub(i);
        setSubActive(focusFirst ? 0 : null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
        const inSub = sub !== null && subActive !== null;
        const list = inSub ? items[sub].children ?? [] : items;
        const index = inSub ? subActive : active;
        const move = (d: number) => {
            const next = (index + d + list.length) % list.length;
            if (inSub) setSubActive(next);
            else {
                setActive(next);
                setSub(null);
            }
        };
        switch (e.key) {
            case "ArrowDown":
                move(1);
                break;
            case "ArrowUp":
                move(-1);
                break;
            case "Home":
                if (inSub) setSubActive(0);
                else setActive(0);
                break;
            case "End":
                if (inSub) setSubActive(list.length - 1);
                else setActive(list.length - 1);
                break;
            case "ArrowRight":
                if (!inSub && items[active].children) openSub(active, true);
                break;
            case "ArrowLeft":
                if (inSub || sub !== null) {
                    setSub(null);
                    setSubActive(null);
                }
                break;
            case "Enter":
            case " ":
                if (!inSub && items[active].children) openSub(active, true);
                else run(list[index]);
                break;
            case "Escape":
                if (inSub) {
                    setSub(null);
                    setSubActive(null);
                } else onClose();
                break;
            case "Tab":
                onClose();
                break;
            default:
                return;
        }
        e.preventDefault();
        e.stopPropagation();
    };

    const row = (entry: MenuEntry, selected: boolean) => (
        <>
            <span className="flex-1">{entry.label}</span>
            {entry.shortcut && <span className="pl-6 text-ide-muted">{entry.shortcut}</span>}
            {entry.children && <FiChevronRight size={13} className={selected ? "text-white" : "text-ide-muted"} aria-hidden />}
        </>
    );

    const activeId = sub !== null && subActive !== null ? `egg-ed-menu-${sub}-${subActive}` : `egg-ed-menu-${active}`;

    return (
        <div
            ref={rootRef}
            className="absolute z-30"
            style={{ left: pos.left, top: pos.top, visibility: pos.ready ? "visible" : "hidden" }}
            onContextMenu={(e) => e.preventDefault()}
        >
            <div
                ref={menuRef}
                role="menu"
                aria-label="Code actions"
                tabIndex={-1}
                aria-activedescendant={activeId}
                onKeyDown={onKeyDown}
                className="egg-ed-menu min-w-52 select-none rounded-md border border-ide-border bg-ide-panel py-1 font-sans text-[13px] text-ide-text shadow-2xl outline-none"
            >
                {items.map((entry, i) => {
                    const selected = active === i && (sub === null || sub === i);
                    return (
                        <div key={entry.label}>
                            {entry.separator && <div role="separator" className="mx-2 my-1 h-px bg-ide-border" />}
                            <div
                                id={`egg-ed-menu-${i}`}
                                data-index={i}
                                role="menuitem"
                                aria-haspopup={entry.children ? "menu" : undefined}
                                aria-expanded={entry.children ? sub === i : undefined}
                                onPointerEnter={() => {
                                    setActive(i);
                                    if (entry.children) openSub(i, false);
                                    else setSub(null);
                                }}
                                onClick={() => (entry.children ? openSub(i, true) : run(entry))}
                                className={`mx-1 flex items-center gap-2 rounded px-2.5 py-1.5 ${selected ? "bg-ide-selected text-white" : ""}`}
                            >
                                {row(entry, selected)}
                            </div>
                        </div>
                    );
                })}
            </div>
            {sub !== null && items[sub].children && (
                <div
                    ref={subRef}
                    role="menu"
                    aria-label={items[sub].label}
                    className="egg-ed-menu absolute min-w-56 select-none rounded-md border border-ide-border bg-ide-panel py-1 font-sans text-[13px] text-ide-text shadow-2xl"
                    style={{
                        top: subPos.top,
                        ...(subPos.left ? { right: "100%", marginRight: 2 } : { left: "100%", marginLeft: 2 }),
                    }}
                >
                    {items[sub].children!.map((child, j) => (
                        <div
                            key={child.label}
                            id={`egg-ed-menu-${sub}-${j}`}
                            role="menuitem"
                            onPointerEnter={() => setSubActive(j)}
                            onClick={() => run(child)}
                            className={`mx-1 flex items-center gap-2 rounded px-2.5 py-1.5 ${subActive === j ? "bg-ide-selected text-white" : ""}`}
                        >
                            {row(child, subActive === j)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
