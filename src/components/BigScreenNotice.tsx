import { useEffect, useRef, useState } from "react";
import { MdCheck, MdLaptopMac, MdLink, MdShare, MdSmartphone } from "react-icons/md";
import { Shape, ShapeIcon } from "../ide/phone/shapes.tsx";
import { ACHIEVEMENTS } from "../utils/achievements.ts";
import { markBigScreenSeen } from "../utils/bigScreen.ts";

/**
 * Shown once per session on phones and tablets only (never on a computer, whatever its window size), after the splash: the site works there, but the IDE, the emulator, the
 * keyboard shortcuts and most easter eggs are made for a laptop or desktop. The visitor can carry on, or keep the link
 * to open it later on a computer.
 */
export default function BigScreenNotice({ theme, onClose }: { theme: "dark" | "light"; onClose: () => void }) {
    const [dontShow, setDontShow] = useState(false);
    const [copied, setCopied] = useState(false);
    const first = useRef<HTMLButtonElement>(null);
    const url = __HOMEPAGE__ || location.origin;
    const canShare = typeof navigator.share === "function";

    const close = () => {
        markBigScreenSeen(dontShow);
        onClose();
    };
    const closeRef = useRef(close);
    useEffect(() => {
        closeRef.current = close;
    });

    useEffect(() => {
        first.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const keepLink = async () => {
        if (canShare) {
            try {
                await navigator.share({ title: document.title, text: "Open this on my laptop", url });
            } catch {
                /* cancelled */
            }
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            /* no clipboard */
        }
    };

    const btn = "ov-press inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold";
    return (
        <div className={`m3-${theme} fixed inset-0 z-[57] grid place-items-center overflow-y-auto bg-black/60 p-4 font-sans`}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bigscreen-title"
                aria-describedby="bigscreen-text"
                className="egg-app-pop relative w-full max-w-sm rounded-[28px] bg-surface-container-high p-6 text-on-surface shadow-2xl"
            >
                {/* A laptop on a turning sunny shape, the phone tucked in front of it */}
                <div className="relative mx-auto h-32 w-40" aria-hidden>
                    <Shape name="sunny" className="m3x-spin absolute inset-0 m-auto h-32 w-32 fill-primary-container" />
                    <span className="absolute inset-0 grid place-items-center text-on-primary-container">
                        <MdLaptopMac size={72} />
                    </span>
                    <span className="absolute bottom-1 right-2">
                        <ShapeIcon icon={MdSmartphone} shape="cookie9" tone="tertiary" size={44} />
                    </span>
                </div>

                <h2 id="bigscreen-title" className="mt-4 text-center text-[24px] font-bold leading-8 tracking-tight">
                    Better on a computer
                </h2>
                <div id="bigscreen-text" className="mt-2 space-y-2 text-center text-[15px] leading-6 text-on-surface-variant">
                    <p>
                        Everything works on this screen, but the site is built for a laptop or desktop (a MacBook, a PC…): the full IDE,
                        the emulator running my apps side by side with their code, keyboard shortcuts, and most of the{" "}
                        {ACHIEVEMENTS.length} hidden easter eggs.
                    </p>
                    <p>Have a look here, then come back on a bigger screen for the full experience.</p>
                </div>

                <div className="mt-6 grid gap-2">
                    <button ref={first} type="button" onClick={close} className={`${btn} bg-primary text-on-primary`}>
                        Continue on this device
                    </button>
                    <button type="button" onClick={keepLink} className={`${btn} border border-outline text-on-surface`}>
                        {copied ? <MdCheck size={19} /> : canShare ? <MdShare size={18} /> : <MdLink size={20} />}
                        {copied ? "Link copied" : canShare ? "Send the link to my laptop" : "Copy the link for later"}
                    </button>
                </div>

                <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 text-[14px] text-on-surface-variant">
                    <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
                    Don't show this again
                </label>
            </div>
        </div>
    );
}
