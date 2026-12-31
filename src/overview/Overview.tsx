import { openShareCard } from "../utils/shareCard.ts";
import { type CSSProperties, lazy, type MouseEvent, type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import VibeRole from "../components/VibeRole.tsx";
import { flushSync } from "react-dom";
import { useAvatarSwap } from "../utils/useAvatarSwap.ts";
import { useExpressiveScrollbar } from "../utils/expressiveScrollbar.ts";
import { cookiePath } from "../utils/shapes.ts";
import {
    MdApps,
    MdBusiness,
    MdArrowForward,
    MdCode,
    MdPlayArrow,
    MdSchedule,
    MdPlayCircle,
    MdDarkMode,
    MdDownload,
    MdExpandMore,
    MdFormatQuote,
    MdLightMode,
    MdOpenInNew,
    MdOutlineApps,
    MdOutlineMail,
    MdOutlinePerson,
    MdOutlineRateReview,
    MdOutlineSchool,
    MdOutlineWork,
    MdPerson,
    MdPlace,
    MdRateReview,
    MdSchool,
    MdSend,
    MdShop,
    MdMail,
    MdWork,
    MdChevronLeft,
    MdChevronRight,
    MdCheck,
    MdTranslate,
    MdPalette,
    MdSync,
    MdAutoAwesome,
    MdBugReport,
    MdDescription,
    MdRule,
    MdScience,
    MdCloudQueue,
    MdGroups,
    MdOutlineArchitecture,
    MdEmojiEvents,
    MdPeopleAlt,
    MdShare,
} from "react-icons/md";
import { RiToolsFill, RiToolsLine } from "react-icons/ri";
import { FaGithub, FaLinkedin, FaMedium } from "react-icons/fa6";
import type { IconType } from "react-icons";
import { AppIcon } from "../components/ui.tsx";
import { about, asset, countryCount, resumeFileName, resumeUrl, currentRole, experience, profile, testimonials, yearsOfExperience } from "../utils/content.ts";
import { useLatestApk } from "../utils/latestApk.ts";
import { APP_GROUPS, isAndroidProject, ownerLabel, PLATFORM_LABELS, projects, storeAppCount, storeLabel, storeNote } from "../utils/projects.ts";
import { pascal } from "../ide/tokens.ts";
import { APPS, type AppId } from "../ide/apps.ts";
import useContactForm from "../utils/useContactForm.ts";
import { spawnRipple } from "../utils/ripple.ts";
import { OutlinedTextField } from "../ide/phone/m3.tsx";
import { Shape, ShapeDefs, ShapeIcon, VerifiedBadge } from "../ide/phone/shapes.tsx";
import { clipTo, type Tone, TONE_CLASS, TONES } from "../ide/phone/tones.ts";
import { SHAPE_NAMES, type ShapeName } from "../utils/shapes.ts";
import { coverRadius, shapeKeyframes } from "../utils/shapeReveal.ts";
import { ACHIEVEMENT_TOTAL, unlock, unlockedCount, useAchievements } from "../utils/achievements.ts";
import { fetchVisitorCountries, fetchVisitorTotal, flagOf, type VisitorCountry } from "../utils/analytics.ts";

// The intro reel loads only when someone opens it
const ReelDialog = lazy(() => import("../reel/ReelDialog.tsx"));

interface OverviewProps {
    /** Switch to the IDE with a given file open */
    onOpenInIde: (fileId: string) => void;
    /** Switch to the IDE and launch an app's live demo on the virtual phone */
    onTryApp: (id: AppId) => void;
    onFeedback: () => void;
    /** Switch to the IDE with the Achievements tool window open */
    onAchievements: () => void;
}

const THEME_KEY = "kvrae-overview-theme";
const androidApps = projects.filter(isAndroidProject);
/** An app's place across both groups, for the staggered entrance and the cycling shapes and tones */
const appIndex = (app: (typeof projects)[number]) => APP_GROUPS.flatMap((g) => g.apps).indexOf(app);
const otherProjects = projects.filter((p) => !isAndroidProject(p));
/** The app's live demo on the virtual phone, if it has one */
const demoFor = (name: string) => APPS.find((a) => a.id !== "kvrae" && a.launchFile === `project-${pascal(name)}`);
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type SectionId = "about" | "skills" | "apps" | "experience" | "education" | "reviews" | "contact";

interface NavEntry {
    id: SectionId;
    label: string;
    icon: IconType;
    activeIcon: IconType;
    /** Shown in the phone-width bottom bar (it fits five) */
    mobile?: boolean;
}

const NAV: NavEntry[] = [
    { id: "about", label: "About", icon: MdOutlinePerson, activeIcon: MdPerson, mobile: true },
    { id: "skills", label: "Skills", icon: RiToolsLine, activeIcon: RiToolsFill, mobile: true },
    { id: "apps", label: "Apps", icon: MdOutlineApps, activeIcon: MdApps, mobile: true },
    { id: "experience", label: "Work", icon: MdOutlineWork, activeIcon: MdWork, mobile: true },
    { id: "education", label: "Education", icon: MdOutlineSchool, activeIcon: MdSchool },
    { id: "reviews", label: "Reviews", icon: MdOutlineRateReview, activeIcon: MdRateReview },
    { id: "contact", label: "Contact", icon: MdOutlineMail, activeIcon: MdMail, mobile: true },
];

/* Shapes and tones cycle through lists, so neighbours never look the same (M3 Expressive) */
const shapeAt = (i: number): ShapeName => SHAPE_NAMES[i % SHAPE_NAMES.length];
const toneAt = (i: number): Tone => TONES[i % TONES.length];

const SKILL_ICONS: [RegExp, IconType][] = [
    [/test/i, MdScience],
    [/doc/i, MdDescription],
    [/lint|quality/i, MdRule],
    [/language|platform/i, MdCode],
    [/debug|profil/i, MdBugReport],
    [/architecture/i, MdOutlineArchitecture],
    [/ui|ux|tool/i, MdPalette],
    [/offline|realtime|location/i, MdSync],
    [/ai/i, MdAutoAwesome],
    [/backend|devops/i, MdCloudQueue],
    [/collab/i, MdGroups],
];
const skillIcon = (group: string) => SKILL_ICONS.find(([re]) => re.test(group))?.[1] ?? MdCode;

/* ---------- Small M3 pieces (desktop-sized; the phone has its own in ide/phone/m3.tsx) ---------- */

type Variant = "filled" | "tonal" | "outlined" | "text";
const VARIANT: Record<Variant, string> = {
    filled: "bg-primary text-on-primary shadow-sm hover:shadow-md",
    tonal: "bg-secondary-container text-on-secondary-container",
    outlined: "border border-outline text-primary",
    text: "text-primary",
};

function M3Button({ variant = "filled", icon: Icon, href, onClick, type = "button", disabled, className = "", children }: {
    variant?: Variant;
    icon?: IconType;
    href?: string;
    onClick?: () => void;
    type?: "button" | "submit";
    disabled?: boolean;
    className?: string;
    children: ReactNode;
}) {
    const cls = `m3-state ov-press inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium tracking-[0.01em] ${
        Icon ? "pl-4 pr-6" : "px-6"
    } ${variant === "text" ? "!px-3" : ""} ${VARIANT[variant]} disabled:opacity-40 ${className}`;
    const body = (
        <>
            {Icon && <Icon size={18} className="shrink-0" />}
            {children}
        </>
    );
    if (href) {
        const external = !href.startsWith("mailto:") && !href.startsWith("#");
        return <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{body}</a>;
    }
    return <button type={type} onClick={onClick} disabled={disabled} className={cls}>{body}</button>;
}

function IconBtn({ icon: Icon, label, onClick }: { icon: IconType; label: string; onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} aria-label={label} title={label} className="m3-state grid h-10 w-10 place-items-center rounded-full text-on-surface-variant">
            <Icon size={22} />
        </button>
    );
}

function Chip({ children }: { children: ReactNode }) {
    return <span className="inline-flex h-8 items-center rounded-[10px] bg-surface-container-highest px-3 text-sm font-medium text-on-surface">{children}</span>;
}

function FilterChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`m3-state ov-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] px-3.5 text-sm font-medium ${
                selected ? "bg-secondary-container pl-2 text-on-secondary-container" : "border border-outline text-on-surface-variant"
            }`}
        >
            {selected && (
                <svg viewBox="0 0 24 24" className="ov-check h-[18px] w-[18px]" fill="currentColor" aria-hidden>
                    <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                </svg>
            )}
            {children}
        </button>
    );
}

const COOKIE_9 = cookiePath(9);
const COOKIE_4 = cookiePath(4, 200, 0.14);
const FLOWER_6 = cookiePath(6, 200, 0.13);
const SUNNY_12 = cookiePath(12, 200, 0.045);
const SQUIRCLE_4 = cookiePath(4, 200, 0.07);

/**
 * M3 Expressive shape morph: the path flows through a loop of shapes (all share 144 points, so they interpolate).
 * Morphing re-lays out the SVG every frame, so it pauses while off-screen or covered by the splash.
 */
function MorphPath({ shapes, dur, className }: { shapes: string[]; dur: number; className: string }) {
    const pathRef = useRef<SVGPathElement>(null);
    const loop = [...shapes, shapes[0]];
    const ease = Array(shapes.length).fill("0.4 0 0.2 1").join(";");

    useEffect(() => {
        const svg = pathRef.current?.ownerSVGElement;
        if (!svg) return;
        let onScreen = true;
        const html = document.documentElement;
        const update = () => (onScreen && !("covered" in html.dataset) ? svg.unpauseAnimations() : svg.pauseAnimations());
        const io = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            update();
        });
        io.observe(svg);
        const mo = new MutationObserver(update);
        mo.observe(html, { attributes: true, attributeFilter: ["data-covered"] });
        update();
        return () => {
            io.disconnect();
            mo.disconnect();
        };
    }, []);

    return (
        <path ref={pathRef} d={shapes[0]} className={className}>
            {!prefersReducedMotion() && (
                <animate
                    attributeName="d"
                    dur={`${dur}s`}
                    repeatCount="indefinite"
                    values={loop.join(";")}
                    keyTimes={loop.map((_, i) => (i / shapes.length).toFixed(3)).join(";")}
                    calcMode="spline"
                    keySplines={ease}
                />
            )}
        </path>
    );
}

/* ---------- Motion hooks ---------- */

/** Adds is-visible once the element scrolls into view (sections rise in) */
function useReveal<T extends HTMLElement>(rootMargin = "0px 0px -12% 0px") {
    const ref = useRef<T>(null);
    const [visible, setVisible] = useState(prefersReducedMotion);
    useEffect(() => {
        const el = ref.current;
        if (!el || visible) return;
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setVisible(true);
                io.disconnect();
            }
        // A ratio threshold can never be reached by a section taller than the screen
        // divided by it (Apps on a phone), so reveal once its top edge is a bit inside instead
        }, { threshold: 0, rootMargin });
        io.observe(el);
        return () => io.disconnect();
    }, [visible, rootMargin]);
    return { ref, visible };
}

/** Counts up from 0 once visible */
function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
    // Counts as soon as any of it shows, so a number peeking at the bottom never sits at 0
    const { ref, visible } = useReveal<HTMLSpanElement>("0px");
    const [value, setValue] = useState(() => (prefersReducedMotion() ? to : 0));
    useEffect(() => {
        if (!visible || prefersReducedMotion()) return;
        const start = performance.now();
        let frame = 0;
        const tick = (now: number) => {
            const t = Math.min((now - start) / 1100, 1);
            setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [visible, to]);
    return <span ref={ref}>{value}{suffix}</span>;
}

function Section({ id, title, subtitle, action, children }: { id: SectionId; title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
    const { ref, visible } = useReveal<HTMLElement>();
    const index = NAV.findIndex((n) => n.id === id);
    return (
        <section id={id} ref={ref} data-section={id} className={`ov-reveal scroll-mt-6 ${visible ? "is-visible" : ""}`}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-start gap-4">
                    <ShapeIcon icon={NAV[index].activeIcon} shape={shapeAt(index)} tone={toneAt(index)} size={52} className="ov-item mt-0.5" />
                    <div>
                        <h2 className="text-[30px] font-bold leading-9 tracking-tight text-on-surface sm:text-[36px] sm:leading-[44px]"><span className="ov-grad">{title}</span></h2>
                        {subtitle && <p className="mt-1 text-base text-on-surface-variant">{subtitle}</p>}
                    </div>
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

/* ---------- Sections ---------- */

function Hero({ theme, onToggleTheme, onWatchIntro }: { theme: "dark" | "light"; onToggleTheme: (e: MouseEvent<HTMLElement>) => void; onWatchIntro: () => void }) {
    const facts = [
        { to: yearsOfExperience, suffix: "+", label: "Years of experience" },
        { to: storeAppCount, label: "My apps on stores" },
        { to: countryCount, label: "Countries worked with" },
    ];
    // Pixel avatar ("KvRae") or photo ("Karam Mannai"); the photo turns the card Android green
    const { real, bind } = useAvatarSwap();

    return (
        <section id="about" data-section="about" className="scroll-mt-6 2xl:grid 2xl:grid-cols-[minmax(0,1fr)_17rem] 2xl:gap-4">
            <div
                className={`ov-hero relative overflow-hidden rounded-[36px] bg-primary-container px-6 pb-7 pt-6 text-on-primary-container avatar-tint sm:px-10 sm:pb-10 sm:pt-8 ${real ? "android-tint" : ""}`}
            >
                {/* Decorative shapes */}
                <svg viewBox="0 0 200 200" className="ov-spin-slow ov-parallax pointer-events-none absolute -right-16 -top-20 h-72 w-72 opacity-25" style={{ "--depth": 0.35 } as CSSProperties} aria-hidden>
                    <path d={COOKIE_4} className="fill-on-primary-container/30" />
                </svg>
                <svg viewBox="0 0 200 200" className="ov-spin-rev ov-parallax pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 opacity-15" style={{ "--depth": -0.25 } as CSSProperties} aria-hidden>
                    <path d={COOKIE_9} className="fill-on-primary-container/40" />
                </svg>

                <div className="absolute right-3 top-3">
                    <button
                        type="button"
                        onClick={onToggleTheme}
                        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                        title={theme === "dark" ? "Light theme" : "Dark theme"}
                        className="m3-state ov-press grid h-10 w-10 place-items-center rounded-full text-on-primary-container"
                    >
                        <span key={theme} className="ov-theme-icon grid place-items-center">
                            {theme === "dark" ? <MdLightMode size={22} /> : <MdDarkMode size={22} />}
                        </span>
                    </button>
                </div>

                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
                    <button
                        type="button"
                        {...bind}
                        aria-label={real ? "Show my avatar" : "Show my photo"}
                        className="ov-pop relative grid h-36 w-36 shrink-0 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-on-primary-container/40"
                    >
                        <svg viewBox="0 0 200 200" className="ov-spin absolute inset-0 h-full w-full" aria-hidden>
                            <MorphPath shapes={[COOKIE_9, FLOWER_6, SUNNY_12, SQUIRCLE_4]} dur={14} className="fill-primary" />
                        </svg>
                        <img src={asset(about.avatar)} alt={about.alias} data-on={!real} className="avatar-swap absolute h-28 w-28 bg-surface object-cover" style={clipTo("cookie9")} />
                        <img src={asset(about.photo)} alt={about.fullName.trim()} data-on={real} className="avatar-swap absolute h-28 w-28 bg-primary-container object-cover" style={clipTo("cookie9")} />
                    </button>
                    <div className="min-w-0">
                        <p className="ov-rise text-sm font-medium tracking-wide opacity-80" style={{ animationDelay: "80ms" }}>Hi, I'm</p>
                        <h1 className="ov-rise text-[40px] font-extrabold leading-[46px] tracking-[-0.03em] sm:text-[58px] sm:leading-[64px]" style={{ animationDelay: "140ms" }} aria-live="polite">
                            {/* Both names share one spot and cross-fade, so the line never jumps */}
                            <span className="avatar-name">
                                <span data-on={!real} aria-hidden={real}><span className="ov-grad ov-grad-hero ov-grad-now">{about.alias}</span><VerifiedBadge /></span>
                                <span data-on={real} aria-hidden={!real}><span className="ov-grad ov-grad-hero ov-grad-now">{about.fullName.trim()}</span><VerifiedBadge /></span>
                            </span>
                        </h1>
                        <p className="ov-rise mt-1 text-[22px] font-semibold leading-7" style={{ animationDelay: "200ms" }}>
                            {/* The alias gets a joke title; the real name, the real one */}
                            <span className="avatar-name">
                                <span data-on={!real} aria-hidden={real}><VibeRole /></span>
                                <span data-on={real} aria-hidden={!real}>{currentRole?.role ?? about.role}</span>
                            </span>
                        </p>
                        <p className="ov-rise mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-85" style={{ animationDelay: "260ms" }}>
                            {/* The alias works for open source from localhost; the real name, the real job and city */}
                            <span className="avatar-name">
                                <span data-on={!real} aria-hidden={real}>at {about.aliasCompany}</span>
                                <span data-on={real} aria-hidden={!real}>{currentRole ? `at ${currentRole.company}` : ""}</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <MdPlace size={16} />
                                <span className="avatar-name">
                                    <span data-on={!real} aria-hidden={real}>{about.aliasLocation}</span>
                                    <span data-on={real} aria-hidden={!real}>{about.location}</span>
                                </span>
                            </span>
                        </p>
                    </div>
                </div>

                <p className="ov-rise relative mt-6 max-w-2xl text-base leading-7 opacity-90 sm:text-lg sm:leading-8" style={{ animationDelay: "320ms" }}>
                    {profile.summary}
                </p>
                <ul className="ov-rise relative mt-4 grid max-w-3xl gap-x-6 gap-y-2 text-sm leading-6 sm:grid-cols-2" style={{ animationDelay: "350ms" }}>
                    {profile.highlights.map((h) => {
                        const [label, rest] = h.split(/:\s(.+)/);
                        return (
                            <li key={h} className="flex gap-2">
                                <MdCheck size={18} className="mt-[3px] shrink-0" />
                                <span>{rest ? <><span className="font-semibold">{label}:</span> <span className="opacity-90">{rest}</span></> : h}</span>
                            </li>
                        );
                    })}
                </ul>
                <p className="ov-rise relative mt-4 inline-flex items-center gap-2 rounded-full bg-on-primary-container/10 px-3 py-1 text-sm font-medium" style={{ animationDelay: "365ms" }}>
                    <span className="h-2 w-2 rounded-full bg-tertiary" /> {profile.openTo}
                </p>

                {/* Connected button group: the pressed button widens */}
                <div className="ov-rise m3x-group relative mt-6 w-full max-w-xl" style={{ animationDelay: "380ms" }}>
                    <a
                        href={resumeUrl}
                        download={resumeFileName}
                        className="m3-state m3x-press inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-on-primary-container px-5 text-[15px] font-semibold text-primary-container shadow-md"
                    >
                        {/* Short label on phones, so the group stays on one line */}
                        <MdDownload size={20} /> <span className="sm:hidden">Résumé</span><span className="max-sm:hidden">Download résumé</span>
                    </a>
                    <button
                        type="button"
                        onClick={onWatchIntro}
                        className="m3-state m3x-press inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-on-primary-container/12 px-5 text-[15px] font-semibold"
                    >
                        <MdPlayCircle size={20} /> <span className="sm:hidden">Intro</span><span className="max-sm:hidden">Watch intro</span>
                    </button>
                    <a
                        href={about.socials.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="m3-state m3x-press inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-on-primary-container/12 px-5 text-[15px] font-semibold"
                    >
                        {/* Icon only on phones, so the three buttons stay on one line */}
                        <FaLinkedin size={18} /> <span className="max-sm:sr-only">LinkedIn</span>
                    </a>
                </div>
            </div>

            {/* Stats on tonal tiles, each with its own turning shape */}
            {/* Wide screens: the tiles stand beside the hero, filling its height */}
            <dl className="mt-4 grid grid-cols-3 gap-3 2xl:mt-0 2xl:grid-cols-1 2xl:grid-rows-3">
                {facts.map((f, i) => {
                    const tone = TONE_CLASS[toneAt(i)];
                    return (
                        <div key={f.label} className={`ov-rise ov-lift group relative overflow-hidden rounded-[28px] p-4 sm:p-6 2xl:flex 2xl:flex-col 2xl:justify-end ${tone.bg} ${tone.text}`} style={{ animationDelay: `${440 + i * 70}ms` }}>
                            <Shape name={(["cookie9", "flower", "sunny"] as const)[i]} className="ov-spin-slow pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 fill-current opacity-10 transition-transform duration-500 group-hover:scale-125 sm:h-40 sm:w-40" />
                            <dd className="relative text-[34px] font-extrabold leading-10 tracking-tight sm:text-[52px] sm:leading-[56px]">
                                <CountUp to={f.to} suffix={f.suffix} />
                            </dd>
                            <dt className="relative mt-1 text-xs font-medium opacity-85 sm:text-sm">{f.label}</dt>
                        </div>
                    );
                })}
            </dl>
        </section>
    );
}

function Skills() {
    const [group, setGroup] = useState<string | null>(null);
    const shown = profile.skills.filter((g) => !group || g.group === group);
    return (
        <Section id="skills" title="Skills" subtitle="Tap a category to focus on it.">
            <div className="phone-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                <FilterChip selected={group === null} onClick={() => setGroup(null)}>All</FilterChip>
                {profile.skills.map((g) => (
                    <FilterChip key={g.group} selected={group === g.group} onClick={() => setGroup(group === g.group ? null : g.group)}>
                        {g.group}
                    </FilterChip>
                ))}
            </div>
            <div key={group ?? "all"} className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {shown.map((g, i) => {
                    const k = profile.skills.indexOf(g);
                    return (
                    <div key={g.group} className="ov-item ov-lift group rounded-[28px] bg-surface-container-low p-5 sm:p-6" style={{ "--i": i } as CSSProperties}>
                        <div className="flex items-center gap-3">
                            <ShapeIcon icon={skillIcon(g.group)} shape={shapeAt(k)} tone={toneAt(k)} size={44} />
                            <h3 className="min-w-0 flex-1 text-lg font-bold tracking-tight">{g.group}</h3>
                            <span className="rounded-full bg-surface-container-highest px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant">{g.items.length}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {g.items.map((s, j) => (
                                <span key={s} className="ov-chip" style={{ "--i": i, "--j": j } as CSSProperties}>
                                    <Chip>{s}</Chip>
                                </span>
                            ))}
                        </div>
                    </div>
                    );
                })}
            </div>
        </Section>
    );
}

/** Downloads the newest APK */
function DownloadApk({ url }: { url: string }) {
    return <M3Button icon={MdDownload} href={useLatestApk(url)}>Download APK</M3Button>;
}

function Apps({ onOpenInIde, onTryApp }: Pick<OverviewProps, "onOpenInIde" | "onTryApp">) {
    return (
        <Section id="apps" title="Android apps I've built" subtitle="My own apps and apps I built for clients. Most can be tried right here, on a virtual phone in your browser.">
            {APP_GROUPS.map((group, g) => (
            <div key={group.id} className={g ? "mt-10" : ""}>
            {/* Group heading: my own apps, then the ones built for companies */}
            <div className="ov-item mb-4 flex items-start gap-3" style={{ "--i": appIndex(group.apps[0]) } as CSSProperties}>
                <ShapeIcon icon={group.id === "personal" ? MdPerson : MdBusiness} shape={group.id === "personal" ? "flower" : "cookie9"} tone={group.id === "personal" ? "tertiary" : "secondary"} size={44} />
                <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-xl font-bold leading-7 tracking-tight">
                        {group.title}
                        <span className="rounded-full bg-surface-container-highest px-2 py-0.5 text-xs font-semibold text-on-surface-variant">{group.apps.length}</span>
                    </h3>
                    <p className="text-sm leading-5 text-on-surface-variant">{group.text}</p>
                </div>
            </div>
            <ul className={`grid gap-4 sm:grid-cols-2 ${group.apps.length >= 3 ? "2xl:grid-cols-3" : ""}`}>
                {group.apps.map((app) => {
                    const i = appIndex(app);
                    const demo = demoFor(app.name);
                    return (
                    <li
                        key={app.name}
                        style={{ "--i": i } as CSSProperties}
                        className="ov-item group flex flex-col rounded-[32px] bg-surface-container-low p-6 shadow-[0_1px_2px_rgba(0,0,0,0.3),0_1px_3px_1px_rgba(0,0,0,0.15)] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_2px_3px_rgba(0,0,0,0.3),0_6px_10px_4px_rgba(0,0,0,0.15)]"
                    >
                        <div className="flex items-center gap-4">
                            <div className="relative grid h-[72px] w-[72px] shrink-0 place-items-center">
                                <Shape name={shapeAt(i)} className={`absolute inset-0 h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-45 group-hover:scale-110 ${TONE_CLASS[toneAt(i)].fill}`} />
                                <span className="relative transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-6">
                                    <AppIcon name={app.name} icon={app.icon} />
                                </span>
                            </div>
                            <div className="min-w-0">
                                <h3 className="truncate text-2xl font-bold leading-8 tracking-tight">{app.name}</h3>
                                <span className="mt-1 flex flex-wrap gap-1.5">
                                    <span className="inline-flex h-6 items-center rounded-full bg-tertiary-container px-2.5 text-xs font-semibold text-on-tertiary-container">
                                        {PLATFORM_LABELS[app.platform]}
                                    </span>
                                    {app.isNew && <span className="new-badge inline-flex h-6 items-center rounded-full bg-primary px-2.5 text-xs font-bold text-on-primary">New</span>}
                                    {/* The company a client app was built for (the group heading already says which kind it is) */}
                                    {app.client && (
                                        <span className="inline-flex h-6 items-center rounded-full bg-secondary-container px-2.5 text-xs font-semibold text-on-secondary-container">
                                            {ownerLabel(app)}
                                        </span>
                                    )}
                                </span>
                            </div>
                        </div>
                        <p className="mt-4 text-base font-semibold leading-6 text-on-surface">{app.description}</p>
                        <p className="mt-1 flex-1 text-sm leading-6 text-on-surface-variant">{app.summary}</p>
                        <div className="mt-4 flex flex-wrap gap-2">{app.stack.map((s) => <Chip key={s}>{s}</Chip>)}</div>
                        <div className="mt-5 flex flex-wrap items-center gap-2">
                            {app.download && <DownloadApk url={app.download} />}
                            {app.playstore && <M3Button variant={app.download ? "tonal" : undefined} icon={MdShop} href={app.playstore}>{storeLabel(app.playstore).replace(/^Get it on /, "") + storeNote(app)}</M3Button>}
                            {/* Not a button: there is nothing to open yet */}
                            {app.comingSoon && (
                                <span className="inline-flex h-10 items-center gap-2 rounded-full border border-dashed border-outline pl-4 pr-5 text-sm font-medium text-on-surface-variant">
                                    <MdSchedule size={18} aria-hidden /> Coming soon to {app.comingSoon}
                                </span>
                            )}
                            {app.link && <M3Button variant="tonal" icon={MdOpenInNew} href={app.link}>Website</M3Button>}
                            {!demo && (
                                <M3Button variant="outlined" icon={MdCode} onClick={() => onOpenInIde(`project-${pascal(app.name)}`)}>See how it's built</M3Button>
                            )}
                        </div>
                        {demo && (
                            <button
                                type="button"
                                onClick={() => onTryApp(demo.id)}
                                className="m3-state ov-press ov-nudge group/try mt-4 flex w-full items-center gap-3 rounded-[24px] bg-primary-container p-3 pr-4 text-left text-on-primary-container"
                            >
                                <span className="relative grid h-12 w-12 shrink-0 place-items-center text-on-primary">
                                    <Shape name="cookie4" className="absolute inset-0 h-full w-full fill-primary transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/try:rotate-45" />
                                    <MdPlayArrow size={26} className="relative" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-base font-bold leading-6">Try it live</span>
                                    <span className="block text-sm leading-5 opacity-85">Use the app on a virtual phone, right in your browser. Nothing to install.</span>
                                </span>
                                <MdArrowForward size={22} className="ov-nudge-arrow shrink-0" />
                            </button>
                        )}
                    </li>
                    );
                })}
            </ul>
            </div>
            ))}
            {otherProjects.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-sm font-medium text-on-surface-variant">Also built</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {otherProjects.map((p, i) => (
                            <button
                                key={p.name}
                                style={{ "--i": androidApps.length + i } as CSSProperties}
                                type="button"
                                onClick={() => onOpenInIde(`project-${pascal(p.name)}`)}
                                className="m3-state ov-press ov-item inline-flex h-8 items-center gap-2 rounded-lg border border-outline-variant pl-1.5 pr-3 text-sm font-medium"
                                title={p.description}
                            >
                                <span className="grid h-5 w-5 place-items-center rounded-md bg-secondary-container text-[11px] font-bold text-on-secondary-container">{p.name.charAt(0)}</span>
                                {p.name}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </Section>
    );
}

function Experience() {
    const [open, setOpen] = useState<number | null>(0);
    return (
        <Section id="experience" title="Work experience" subtitle={`With teams in ${countryCount} countries, most recent first.`}>
            <ol className="m3x-list m3x-lg">
                {experience.map((job, i) => {
                    const expanded = open === i;
                    const current = /present/i.test(job.period);
                    return (
                        <li key={`${job.company}-${job.period}`} className={`ov-item relative ${expanded ? "m3x-open" : ""}`} style={{ "--i": i } as CSSProperties}>
                            <button
                                type="button"
                                onClick={() => setOpen(expanded ? null : i)}
                                aria-expanded={expanded}
                                className="m3-state relative flex w-full items-center gap-4 px-5 py-4 text-left"
                            >
                                <img
                                    src={asset(job.logoUrl)}
                                    alt=""
                                    className={`relative h-12 w-12 shrink-0 bg-surface object-cover transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${expanded ? "-rotate-6 scale-110" : ""}`}
                                    style={clipTo(expanded ? "cookie9" : "squircle")}
                                    loading="lazy"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2 text-xs font-medium text-on-surface-variant">
                                        {job.period}
                                        {job.location && <span className="inline-flex items-center gap-0.5 opacity-80"><MdPlace size={13} className="shrink-0" /> {job.location}</span>}
                                        {current && <span className="rounded-full bg-tertiary-container px-2 py-0.5 font-semibold text-on-tertiary-container">Current role</span>}
                                    </span>
                                    <span className="mt-0.5 block text-[17px] font-bold tracking-tight">{job.role}</span>
                                    <span className="block text-sm text-on-surface-variant">{job.company}</span>
                                </span>
                                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-[transform,background-color,border-radius] duration-300 ${expanded ? "rotate-180 rounded-[14px] bg-primary text-on-primary" : "bg-surface-container-highest text-on-surface-variant"}`}>
                                    <MdExpandMore size={22} />
                                </span>
                            </button>
                            <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                                <div className="overflow-hidden pl-5 pr-5 sm:pl-[84px] sm:pr-6">
                                    {job.summary && <p className={`mb-2 text-sm font-medium leading-6 ${expanded ? "ov-bullet" : ""}`}>{job.summary}</p>}
                                    <ul className="space-y-2">
                                        {job.description.map((point, j) => (
                                            <li key={point} style={{ "--j": j + 1 } as CSSProperties} className={`flex gap-3 text-sm leading-6 text-on-surface-variant ${expanded ? "ov-bullet" : ""}`}>
                                                <Shape name="sunny" className="mt-[7px] h-2.5 w-2.5 shrink-0 fill-primary" />
                                                {point}
                                            </li>
                                        ))}
                                    </ul>
                                    <div className={`flex flex-wrap gap-1.5 pb-5 ${job.stack?.length ? "pt-3" : ""}`}>
                                        {job.stack?.map((s) => (
                                            <span key={s} className="rounded-[8px] bg-secondary-container px-2 py-0.5 text-xs font-semibold text-on-secondary-container">{s}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </Section>
    );
}

function Education() {
    const e = profile.education;
    return (
        <Section id="education" title="Education">
            <div className="ov-item ov-lift relative flex flex-col gap-5 overflow-hidden rounded-[32px] bg-secondary-container p-6 sm:p-8 text-on-secondary-container sm:flex-row sm:items-center">
                <div className="relative grid h-20 w-20 shrink-0 place-items-center">
                    <svg viewBox="0 0 200 200" className="ov-spin absolute inset-0 h-full w-full" aria-hidden>
                        <MorphPath shapes={[COOKIE_4, SUNNY_12, FLOWER_6]} dur={10} className="fill-surface/60" />
                    </svg>
                    <MdSchool size={34} className="relative" />
                </div>
                <div>
                    <h3 className="text-[24px] font-bold leading-8 tracking-tight">{e.degree}</h3>
                    <p className="mt-1 opacity-90">{e.school} · {e.location}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-sm">
                        <span className="rounded-lg bg-surface/50 px-3 py-1">{e.period}</span>
                        {e.note && <span className="rounded-lg bg-primary px-3 py-1 font-medium text-on-primary">{e.note}</span>}
                    </div>
                </div>
            </div>
            <div className="mt-3">
                <div className="ov-item ov-lift group rounded-[28px] bg-surface-container-low p-5 sm:p-6" style={{ "--i": 1 } as CSSProperties}>
                    <ShapeIcon icon={MdTranslate} shape={shapeAt(1)} tone={toneAt(1)} size={44} />
                    <h3 className="mt-3 text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">Languages</h3>
                    <ul className="mt-1 space-y-0.5">
                        {profile.languages.map((l) => (
                            <li key={l.language} className="text-base">{l.language} <span className="text-sm text-on-surface-variant">· {l.level}</span></li>
                        ))}
                    </ul>
                </div>
            </div>
        </Section>
    );
}

function Reviews({ onFeedback }: { onFeedback: () => void }) {
    const track = useRef<HTMLUListElement>(null);
    const scroll = (dir: number) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: "smooth" });
    return (
        <Section
            id="reviews"
            title="What people say"
            subtitle="Feedback from people I've worked with."
            action={
                <div className="flex items-center gap-1">
                    <span className="hidden gap-1 sm:flex">
                        <IconBtn icon={MdChevronLeft} label="Previous reviews" onClick={() => scroll(-1)} />
                        <IconBtn icon={MdChevronRight} label="Next reviews" onClick={() => scroll(1)} />
                    </span>
                    <M3Button variant="tonal" icon={MdOutlineRateReview} onClick={onFeedback} className="ml-1">Leave feedback</M3Button>
                </div>
            }
        >
            <ul ref={track} className="phone-scroll flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth rounded-[28px] pb-2">
                {testimonials.map((t, i) => {
                    const featured = i === 0;
                    return (
                        <li
                            key={`${t.name}-${t.date}`}
                            style={{ "--i": i } as CSSProperties}
                            className={`ov-item ov-lift group flex w-[85%] shrink-0 snap-start flex-col rounded-[32px] p-6 sm:w-[46%] sm:p-7 ${featured ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high"}`}
                        >
                            <ShapeIcon icon={MdFormatQuote} shape={shapeAt(i + 2)} tone={featured ? "tertiary" : toneAt(i)} size={52} />
                            <p className={`mt-4 flex-1 leading-7 ${featured ? "text-xl font-semibold tracking-tight" : "text-lg"}`}>{t.message}</p>
                            <div className="mt-5 flex items-center gap-3">
                                <img src={asset(t.image)} alt="" className="h-11 w-11 object-cover" style={clipTo(shapeAt(i))} loading="lazy" />
                                <div>
                                    <p className="text-sm font-bold">{t.name}</p>
                                    <p className={`text-xs ${featured ? "opacity-80" : "text-on-surface-variant"}`}>{t.date}</p>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </Section>
    );
}

function Contact({ onSnack }: { onSnack: (message: string) => void }) {
    const { sender, setSender, subject, setSubject, message, setMessage, status, submit } = useContactForm();
    useEffect(() => {
        if (status.message) onSnack(status.message);
    }, [status, onSnack]);

    const links = [
        { href: `mailto:${about.contactEmail}`, label: "Email", value: about.contactEmail, icon: MdOutlineMail },
        { href: about.socials.linkedin, label: "LinkedIn", value: "Connect with me", icon: FaLinkedin },
        { href: about.socials.github, label: "GitHub", value: "See my code", icon: FaGithub },
        { href: profile.medium, label: "Medium", value: "Read my articles", icon: FaMedium },
    ];

    return (
        <Section id="contact" title="Get in touch" subtitle="Hiring for an Android role? I'd love to hear about it.">
            <div className="grid gap-4 md:grid-cols-[1fr_1.3fr]">
                <ul className="m3x-list m3x-lg self-start">
                    {links.map(({ href, label, value, icon: Icon }, i) => {
                        const external = !href.startsWith("mailto:");
                        return (
                            <li key={label}>
                                <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="m3-state group flex items-center gap-4 px-5 py-4">
                                    <ShapeIcon icon={Icon} shape={shapeAt(i)} tone={toneAt(i)} size={46} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-base font-bold">{label}</span>
                                        <span className="block truncate text-sm text-on-surface-variant">{value}</span>
                                    </span>
                                    {external && <MdOpenInNew className="shrink-0 text-on-surface-variant" />}
                                </a>
                            </li>
                        );
                    })}
                </ul>
                <form onSubmit={submit} className="space-y-4 rounded-[32px] bg-surface-container-low p-5 sm:p-7">
                    <OutlinedTextField label="Your email" type="email" value={sender} onChange={setSender} labelClassName="bg-surface-container-low" />
                    <OutlinedTextField label="Subject" value={subject} onChange={setSubject} labelClassName="bg-surface-container-low" />
                    <OutlinedTextField label="Message" value={message} onChange={setMessage} multiline labelClassName="bg-surface-container-low" />
                    <M3Button type="submit" icon={MdSend} disabled={status.kind === "sending"} className="!h-14 w-full !text-base !font-semibold">
                        {status.kind === "sending" ? "Sending…" : "Send message"}
                    </M3Button>
                </form>
            </div>
        </Section>
    );
}

/* ---------- Page ---------- */

/** Plain-language, one-page summary for non-technical visitors in Material 3: no code, no IDE concepts. */
/** The nav label of the section at the top third of the scroller, for the scrollbar's fast-scroll bubble */
function sectionInView(scroller: HTMLElement) {
    const line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.35;
    let id: string | undefined;
    scroller.querySelectorAll<HTMLElement>("[data-section]").forEach((el) => {
        if (el.getBoundingClientRect().top <= line) id = el.dataset.section;
    });
    return NAV.find((n) => n.id === id)?.label ?? NAV[0].label;
}

export default function Overview({ onOpenInIde, onTryApp, onFeedback, onAchievements }: OverviewProps) {
    const [theme, setTheme] = useState<"dark" | "light">(() => (localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark"));
    const [active, setActive] = useState<SectionId>("about");
    const [scrolled, setScrolled] = useState(false);
    const [snack, setSnack] = useState<string | null>(null);
    const [intro, setIntro] = useState(false);
    const scroller = useRef<HTMLDivElement>(null);
    // M3 Expressive scrollbar; its fast-scroll bubble names the section in view
    useExpressiveScrollbar(scroller, { tone: "primary", label: sectionInView });

    const applyTheme = () =>
        setTheme((t) => {
            const next = t === "dark" ? "light" : "dark";
            localStorage.setItem(THEME_KEY, next);
            return next;
        });

    // The new theme spreads from the toggle (View Transitions); plain swap where unsupported
    const toggleTheme = (e: MouseEvent<HTMLElement>) => {
        if (!document.startViewTransition || prefersReducedMotion()) return applyTheme();
        const r = e.currentTarget.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const html = document.documentElement;
        html.dataset.themeSwap = "";
        const vt = document.startViewTransition(() => flushSync(applyTheme));
        // The new theme grows from the toggle as a turning sunny shape (M3 Expressive) rather than a circle
        vt.ready.then(() =>
            html.animate(
                shapeKeyframes({ shape: "sunny", x, y, from: 0, to: coverRadius("sunny", x, y), turn: 90 }),
                { duration: 750, easing: "cubic-bezier(0.2, 0, 0, 1)", pseudoElement: "::view-transition-new(root)" }
            )
        );
        vt.finished.finally(() => delete html.dataset.themeSwap);
    };

    // Scroll-linked motion without re-rendering. --sy is set only on the few parallax shapes (setting it on
    // the scroller made every scroll event restyle the whole page), once per frame and only while it changes.
    // scrollTop is read in the frame too: reading it in the event forces a style update mid-event.
    const parallax = useRef({ frame: 0, applied: -1 });
    const onScroll = (el: HTMLDivElement) => {
        const state = parallax.current;
        if (state.frame) return;
        state.frame = requestAnimationFrame(() => {
            state.frame = 0;
            const y = el.scrollTop;
            setScrolled(y > 400);
            const sy = Math.min(y, 900);
            if (sy === state.applied) return;
            state.applied = sy;
            el.querySelectorAll<HTMLElement>(".ov-parallax").forEach((n) => n.style.setProperty("--sy", String(sy)));
        });
    };
    useEffect(() => () => cancelAnimationFrame(parallax.current.frame), []);

    // Scroll spy: the section crossing the upper third of the viewport is the active one
    useEffect(() => {
        const root = scroller.current;
        if (!root) return;
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const section = (entry.target as HTMLElement).dataset.section as SectionId;
                    setActive(section);
                    if (section === "contact") unlock("whole-story");
                }
            },
            { root, rootMargin: "-30% 0px -65% 0px" }
        );
        root.querySelectorAll("[data-section]").forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

    // The slowly turning decorations tick on the main thread every frame: pause them while they're off-screen
    useEffect(() => {
        const root = scroller.current;
        if (!root) return;
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) (entry.target as HTMLElement).style.animationPlayState = entry.isIntersecting ? "" : "paused";
            },
            { root, rootMargin: "200px 0px" }
        );
        root.querySelectorAll(".ov-spin, .ov-spin-slow, .ov-spin-rev").forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

    useEffect(() => {
        if (!snack) return;
        const id = setTimeout(() => setSnack(null), 4500);
        return () => clearTimeout(id);
    }, [snack]);

    const goTo = (id: SectionId) => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });

    return (
        <div
            className={`${theme === "dark" ? "m3-dark" : "m3-light"} relative flex h-full flex-col bg-surface text-on-surface transition-colors duration-300 lg:flex-row`}
            onPointerDown={spawnRipple}
        >
            <ShapeDefs />
            {/* Navigation rail (desktop) */}
            <nav className="hidden w-24 shrink-0 flex-col items-center gap-1 overflow-y-auto bg-surface py-5 lg:flex" aria-label="Sections">
                <button
                    type="button"
                    onClick={() => goTo("contact")}
                    aria-label="Contact me"
                    title="Contact me"
                    className="m3-state ov-press ov-fab-in mb-6 grid h-14 w-14 place-items-center rounded-[18px] bg-primary-container text-on-primary-container shadow-md"
                >
                    <MdOutlineMail size={24} />
                </button>
                {NAV.map(({ id, label, icon: Icon, activeIcon: ActiveIcon }) => {
                    const selected = active === id;
                    return (
                        <button key={id} type="button" onClick={() => goTo(id)} aria-current={selected ? "true" : undefined} className="group flex w-full flex-col items-center gap-1 py-1.5">
                            <span className={`m3-state ov-press relative grid h-8 w-14 place-items-center rounded-full transition-colors duration-300 ${selected ? "text-on-secondary-container" : "text-on-surface-variant"}`}>
                                <span className={`ov-indicator absolute inset-0 rounded-full bg-secondary-container ${selected ? "is-active" : ""}`} aria-hidden />
                                <span key={String(selected)} className={`relative ${selected ? "ov-icon-pop" : ""}`}>{selected ? <ActiveIcon size={22} /> : <Icon size={22} />}</span>
                            </span>
                            <span className={`text-xs ${selected ? "font-semibold text-on-surface" : "font-medium text-on-surface-variant"}`}>{label}</span>
                        </button>
                    );
                })}
            </nav>

            <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto" onScroll={(e) => onScroll(e.currentTarget)}>
                <div className="mx-auto max-w-5xl space-y-16 xl:max-w-6xl 2xl:max-w-7xl px-5 pb-24 pt-5 sm:pt-8 lg:pb-16">
                    <Hero theme={theme} onToggleTheme={toggleTheme} onWatchIntro={() => setIntro(true)} />
                    <Skills />
                    <Apps onOpenInIde={onOpenInIde} onTryApp={onTryApp} />
                    <Experience />
                    <Education />
                    <Reviews onFeedback={onFeedback} />
                    <Contact onSnack={setSnack} />

                    <footer className="ov-lift relative overflow-hidden rounded-[36px] bg-surface-container p-8 text-center sm:p-10">
                        <svg viewBox="0 0 200 200" className="ov-spin-slow pointer-events-none absolute -left-10 -top-10 h-40 w-40 opacity-30" aria-hidden>
                            <path d={COOKIE_9} className="fill-tertiary-container" />
                        </svg>
                        <p className="relative text-[26px] font-bold leading-8 tracking-tight"><span className="ov-grad ov-grad-now">Step behind the screen</span></p>
                        <p className="relative mx-auto mt-2 max-w-md text-on-surface-variant">
                            See my apps run on a virtual phone, with the code right beside them. Nothing can break, and {ACHIEVEMENT_TOTAL} easter eggs are hiding in there 👀
                        </p>
                        <M3Button className="ov-nudge relative mt-5 !h-12 !text-base" onClick={() => onOpenInIde("readme")}>
                            Open Developer mode <MdArrowForward size={18} className="ov-nudge-arrow" />
                        </M3Button>
                        {/* The trophy card button once every egg is found, then one quiet line of extras under a divider */}
                        <FooterMeta onAchievements={onAchievements} />
                    </footer>
                </div>
            </div>

            {/* Extended FAB (tablets): shrinks to an icon once you scroll. Phones have Contact in the navigation bar, and
                the FAB would sit over the text of a narrow screen */}
            <button
                type="button"
                onClick={() => goTo("contact")}
                aria-label="Contact me"
                className={`m3-state ov-press ov-fab-in absolute bottom-[92px] right-4 z-20 flex h-14 items-center rounded-[18px] bg-primary-container text-on-primary-container shadow-lg transition-[opacity,scale] duration-300 max-sm:hidden lg:hidden ${active === "contact" ? "pointer-events-none scale-75 opacity-0" : ""}`}
            >
                <span className="grid h-14 w-14 place-items-center"><MdOutlineMail size={24} /></span>
                <span className={`overflow-hidden whitespace-nowrap text-sm font-semibold transition-[max-width,padding] duration-300 ${scrolled ? "max-w-0" : "-ml-2 max-w-32 pr-5"}`}>Contact me</span>
            </button>

            {/* Navigation bar (phones and tablets) */}
            <nav className="flex h-20 shrink-0 bg-surface-container lg:hidden" aria-label="Sections">
                {NAV.filter((n) => n.mobile).map(({ id, label, icon: Icon, activeIcon: ActiveIcon }) => {
                    const selected = active === id;
                    return (
                        <button key={id} type="button" onClick={() => goTo(id)} aria-current={selected ? "true" : undefined} className="flex flex-1 flex-col items-center justify-center gap-1">
                            <span className={`m3-state ov-press relative grid h-8 w-16 place-items-center rounded-full transition-colors duration-300 ${selected ? "text-on-secondary-container" : "text-on-surface-variant"}`}>
                                <span className={`ov-indicator absolute inset-0 rounded-full bg-secondary-container ${selected ? "is-active" : ""}`} aria-hidden />
                                <span key={String(selected)} className={`relative ${selected ? "ov-icon-pop" : ""}`}>{selected ? <ActiveIcon size={22} /> : <Icon size={22} />}</span>
                            </span>
                            <span className={`text-xs ${selected ? "font-semibold text-on-surface" : "font-medium text-on-surface-variant"}`}>{label}</span>
                        </button>
                    );
                })}
            </nav>

            {intro && (
                <Suspense fallback={null}>
                    <ReelDialog onClose={() => setIntro(false)} />
                </Suspense>
            )}

            {snack && (
                <div role="status" className="m3-snackbar absolute inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center gap-2 rounded-[14px] bg-inverse-surface py-1 pl-4 pr-1 text-inverse-on-surface shadow-lg lg:bottom-6">
                    <p className="flex-1 py-2.5 text-sm">{snack}</p>
                    <button type="button" onClick={() => setSnack(null)} className="m3-state rounded-full px-3 py-2 text-sm font-medium text-inverse-primary">OK</button>
                </div>
            )}
        </div>
    );
}

/** The footer's extras on one line: easter eggs found (opens the list; the trophy card once all are found), the visitor
 * count (GoatCounter's public total) and where visitors come from (flags, from visitors.json). Plain text, no pills;
 * the visitor parts stay hidden until they load, so they never show a 0 or an error. */
function FooterMeta({ onAchievements }: { onAchievements: () => void }) {
    const count = unlockedCount(useAchievements());
    const done = count === ACHIEVEMENT_TOTAL;
    const [total, setTotal] = useState<string | null>(null);
    const [countries, setCountries] = useState<VisitorCountry[]>([]);
    useEffect(() => {
        let live = true;
        void fetchVisitorTotal().then((t) => live && setTotal(t));
        void fetchVisitorCountries().then((c) => live && setCountries(c));
        return () => {
            live = false;
        };
    }, []);
    const top = countries.slice(0, 6);
    const more = countries.length - top.length;
    const link = "m3-state ov-press -mx-2 inline-flex whitespace-nowrap h-9 items-center gap-1.5 rounded-full px-2 font-medium";
    return (
        <>
        {/* Everything found: a big, obvious button that says what it makes (an image to share), like the apps' "Try it live" */}
        {done && (
            <button
                type="button"
                onClick={openShareCard}
                data-share-card-chip
                className="m3-state ov-press ov-nudge group/trophy relative mx-auto mt-6 flex w-full max-w-lg flex-wrap items-center gap-3 rounded-[24px] bg-primary-container p-3 text-left text-on-primary-container"
            >
                <span className="relative grid h-14 w-14 shrink-0 place-items-center text-on-primary" aria-hidden>
                    <Shape name="cookie9" className="absolute inset-0 h-full w-full fill-primary transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/trophy:rotate-45" />
                    <MdEmojiEvents size={28} className="ov-trophy-icon relative" />
                    <span className="ov-trophy-spark -left-1 top-0" style={{ "--i": 0 } as CSSProperties} />
                    <span className="ov-trophy-spark -right-1 top-1" style={{ "--i": 1 } as CSSProperties} />
                    <span className="ov-trophy-spark -bottom-0.5 left-1" style={{ "--i": 2 } as CSSProperties} />
                </span>
                <span className="min-w-0 flex-1 basis-40">
                    <span className="ov-trophy-text block text-base font-bold leading-6">You found all {ACHIEVEMENT_TOTAL} easter eggs!</span>
                    <span className="block text-sm leading-5 opacity-85">Create your trophy card, an image to share on LinkedIn.</span>
                </span>
                {/* Phones: a full-width button under the text, so "Create card" is never squeezed to an icon */}
                <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-bold text-on-primary max-sm:w-full">
                    <MdAutoAwesome size={17} aria-hidden /> Create card
                </span>
            </button>
        )}
        <div className="relative mx-auto mt-7 flex max-w-2xl flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-outline-variant pt-4 text-sm text-on-surface-variant">
            {/* Once everything is found the trophy card button above says it; the count would only repeat it */}
            {!done && (
                <button type="button" onClick={onAchievements} data-achievements-chip className={`${link} group/eggs`}>
                    <MdEmojiEvents size={18} className="text-primary" aria-hidden />
                    <span><span className="font-bold tabular-nums text-on-surface">{count}/{ACHIEVEMENT_TOTAL}</span> easter eggs found</span>
                    {/* A chevron, so it reads as something to open (the list, with a hint for each) */}
                    <MdChevronRight size={18} className="-ml-1 transition-transform duration-300 group-hover/eggs:translate-x-0.5" aria-hidden />
                </button>
            )}
            {/* Still hunting: the progress card, a plain link beside the count (the trophy card button takes over at the end) */}
            {!done && count > 0 && (
                <button type="button" onClick={openShareCard} data-share-card-link className={`${link} text-primary`}>
                    <MdShare size={17} aria-hidden /> Share my card
                </button>
            )}
            {(total || top.length > 0) && (
                // Visitors and their flags stay together (on phones, the second line)
                <span className="inline-flex items-center gap-x-5 whitespace-nowrap">
                    {total && (
                        <span className="ov-item inline-flex items-center gap-1.5" style={{ "--i": 0 } as CSSProperties} data-visitors>
                            <MdPeopleAlt size={17} className="text-tertiary" aria-hidden />
                            <span><span className="font-bold tabular-nums text-on-surface">{total}</span> {total === "1" ? "visitor" : "visitors"}</span>
                        </span>
                    )}
                    {top.length > 0 && (
                        <span className="ov-item inline-flex items-center gap-1.5" style={{ "--i": 1 } as CSSProperties} data-visitor-countries>
                            <span className="sr-only">Visitors from </span>
                            <span className="inline-flex items-center gap-1 text-base leading-none">
                                {top.map((c) => (
                                    <span key={c.code} role="img" aria-label={c.name} title={`${c.name}: ${c.count.toLocaleString()} ${c.count === 1 ? "visit" : "visits"}`}>
                                        {flagOf(c.code)}
                                    </span>
                                ))}
                            </span>
                            {more > 0 && <span>+{more}</span>}
                        </span>
                    )}
                </span>
            )}
        </div>
        </>
    );
}
