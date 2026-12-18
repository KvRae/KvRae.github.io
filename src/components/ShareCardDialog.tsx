import { useEffect, useRef, useState } from "react";
import { FaLinkedin } from "react-icons/fa";
import { MdCheck, MdClose, MdContentCopy, MdDarkMode, MdDownload, MdEgg, MdEmojiEvents, MdLightMode, MdShare } from "react-icons/md";
import { ShapeIcon } from "../ide/phone/shapes.tsx";
import { ACHIEVEMENTS, type AchievementId, unlockedCount, useAchievements } from "../utils/achievements.ts";
import { about } from "../utils/content.ts";
import { LINKEDIN_POST_URL } from "../utils/consts.ts";
import { drawShareCard, readScheme, shareCaption } from "../utils/shareCard.ts";

const NAME_KEY = "kvrae-share-name";
type SchemeName = "dark" | "light";

const stored = (key: string) => {
    try {
        return localStorage.getItem(key) ?? "";
    } catch {
        return "";
    }
};

/**
 * A card of the easter eggs found, to post (as a comment on the LinkedIn post): a progress card while hunting, the master
 * edition once all are found. It is drawn on a canvas (utils/shareCard.ts) in the site's
 * dark or light scheme, with the visitor's name if they give one, and can be downloaded, copied as an image or shared.
 */
export default function ShareCardDialog({ onClose }: { onClose: () => void }) {
    const unlocked = useAchievements();
    const [scheme, setScheme] = useState<SchemeName>(() => (stored("kvrae-overview-theme") === "light" ? "light" : "dark"));
    const [name, setName] = useState(() => stored(NAME_KEY));
    const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
    const [done, setDone] = useState<"image" | "caption" | null>(null);
    const probes = useRef<Record<SchemeName, HTMLDivElement | null>>({ dark: null, light: null });
    const iconBox = useRef<HTMLDivElement>(null);
    const trophyBox = useRef<HTMLSpanElement>(null);
    const first = useRef<HTMLButtonElement>(null);
    const found = unlockedCount(unlocked);
    const master = found === ACHIEVEMENTS.length;

    useEffect(() => {
        first.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    // Redraw on every change of scheme or name (the name a moment after typing stops)
    useEffect(() => {
        let cancelled = false;
        let url = "";
        const timer = window.setTimeout(async () => {
            const probe = probes.current[scheme];
            const svgs = [...(iconBox.current?.querySelectorAll("svg") ?? [])].map((s) => s.outerHTML);
            const trophy = trophyBox.current?.querySelector(master ? "[data-trophy] svg" : "[data-egg] svg")?.outerHTML;
            if (!probe || !trophy) return;
            const blob = await drawShareCard({
                scheme: readScheme(probe),
                name,
                trophy,
                icons: ACHIEVEMENTS.map((a, i) => ({ svg: svgs[i], shape: a.shape, found: unlocked[a.id as AchievementId] !== undefined })),
                times: Object.values(unlocked).filter((t): t is number => typeof t === "number"),
            });
            if (cancelled) return;
            url = URL.createObjectURL(blob);
            setCard({ blob, url });
        }, 250);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            if (url) URL.revokeObjectURL(url);
        };
    }, [scheme, name, unlocked, master]);

    useEffect(() => {
        try {
            localStorage.setItem(NAME_KEY, name);
        } catch {
            /* private mode */
        }
    }, [name]);

    const flash = (what: "image" | "caption") => {
        setDone(what);
        window.setTimeout(() => setDone((d) => (d === what ? null : d)), 1800);
    };
    const fileName = master ? "kvrae-all-easter-eggs.png" : `kvrae-easter-eggs-${found}-of-${ACHIEVEMENTS.length}.png`;
    const file = card && new File([card.blob], fileName, { type: "image/png" });
    const canShare = !!file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
    const canCopy = typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;

    const copyImage = async () => {
        if (!card) return;
        try {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": card.blob })]);
            flash("image");
        } catch {
            /* refused: Download still works */
        }
    };
    const copyCaption = async () => {
        try {
            await navigator.clipboard.writeText(shareCaption(found));
            flash("caption");
        } catch {
            /* no clipboard */
        }
    };
    const share = async () => {
        if (!file) return;
        try {
            await navigator.share({ files: [file], text: shareCaption(found) });
        } catch {
            /* cancelled */
        }
    };

    const filled = "ov-press inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold";
    return (
        <div className={`m3-${scheme} ach-celebrate fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/60 p-3 font-sans sm:p-6`} onClick={onClose}>
            {/* The schemes' colour roles, read for the canvas; the icons as SVG, serialized onto it */}
            <div hidden aria-hidden>
                <div className="m3-dark" ref={(el) => { probes.current.dark = el; }} />
                <div className="m3-light" ref={(el) => { probes.current.light = el; }} />
                <span ref={trophyBox}><span data-trophy><MdEmojiEvents /></span><span data-egg><MdEgg /></span></span>
                <div ref={iconBox}>{ACHIEVEMENTS.map((a) => <a.icon key={a.id} />)}</div>
            </div>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-card-title"
                onClick={(e) => e.stopPropagation()}
                className="ach-celebrate-card relative grid w-full max-w-[60rem] gap-6 rounded-[32px] bg-surface-container-high p-5 text-on-surface shadow-2xl sm:p-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
            >
                <button ref={first} type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full p-2 text-on-surface-variant hover:bg-surface-container-highest">
                    <MdClose size={20} />
                </button>

                {/* Preview */}
                <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-surface-container">
                    {card ? (
                        <img src={card.url} alt={`Share card: ${master ? "all" : `${found} of`} ${ACHIEVEMENTS.length} easter eggs found on ${about.fullName.trim()}'s portfolio`} className="h-full w-full" />
                    ) : (
                        <span className="absolute inset-0 grid place-items-center text-on-surface-variant">Drawing your card…</span>
                    )}
                </div>

                <div className="flex min-w-0 flex-col">
                    <ShapeIcon icon={master ? MdEmojiEvents : MdEgg} shape="cookie9" tone="primary" size={56} />
                    <h2 id="share-card-title" className="mt-3 pr-8 text-[28px] font-bold leading-9 tracking-tight">{master ? "Your trophy card" : "Your easter egg card"}</h2>
                    <p className="mt-1 text-[15px] leading-6 text-on-surface-variant">
                        {master
                            ? <>You found all {ACHIEVEMENTS.length}: this is the master edition. Post it as a comment on my LinkedIn post and show off a little, you earned it.</>
                            : <>You found {found} of {ACHIEVEMENTS.length}. Post your card as a comment on my LinkedIn post and challenge others to beat it. Find all {ACHIEVEMENTS.length} to unlock the gold master edition.</>}
                    </p>

                    <label className="mt-5 block">
                        <span className="text-[13px] font-semibold text-on-surface-variant">Your name on the card (optional)</span>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value.slice(0, 32))}
                            placeholder="Earned in the wild"
                            className="mt-1.5 h-12 w-full rounded-[14px] border border-outline bg-surface-container px-4 text-[15px] text-on-surface outline-none placeholder:text-on-surface-variant/70 focus:border-2 focus:border-primary"
                        />
                    </label>

                    {/* Connected button group: the card's scheme */}
                    <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Card colours">
                        {(["dark", "light"] as const).map((s, i) => (
                            <button
                                key={s}
                                type="button"
                                role="radio"
                                aria-checked={scheme === s}
                                onClick={() => setScheme(s)}
                                className={`ov-press inline-flex h-10 flex-1 items-center justify-center gap-2 text-[14px] font-semibold transition-[border-radius,background-color] duration-300 ${
                                    scheme === s ? "rounded-full bg-secondary-container text-on-secondary-container" : `bg-surface-container-highest text-on-surface-variant ${i ? "rounded-l-md rounded-r-full" : "rounded-l-full rounded-r-md"}`
                                }`}
                            >
                                {scheme === s ? <MdCheck size={18} /> : s === "dark" ? <MdDarkMode size={18} /> : <MdLightMode size={18} />}
                                {s === "dark" ? "Dark" : "Light"}
                            </button>
                        ))}
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 pt-6">
                        {card && (
                            <a href={card.url} download={fileName} className={`${filled} bg-primary text-on-primary`}>
                                <MdDownload size={19} /> Download
                            </a>
                        )}
                        {canShare && (
                            <button type="button" onClick={share} className={`${filled} bg-primary-container text-on-primary-container`}>
                                <MdShare size={18} /> Share
                            </button>
                        )}
                        {canCopy && card && (
                            <button type="button" onClick={copyImage} className={`${filled} bg-secondary-container text-on-secondary-container`}>
                                {done === "image" ? <MdCheck size={18} /> : <MdContentCopy size={17} />} {done === "image" ? "Copied" : "Copy image"}
                            </button>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={copyCaption} className={`${filled} border border-outline text-on-surface`}>
                            {done === "caption" ? <MdCheck size={18} /> : <MdContentCopy size={17} />} {done === "caption" ? "Caption copied" : "Copy caption"}
                        </button>
                        <a href={LINKEDIN_POST_URL} target="_blank" rel="noopener noreferrer" className={`${filled} text-primary hover:bg-primary/10`}>
                            <FaLinkedin size={17} /> Comment on the post
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
