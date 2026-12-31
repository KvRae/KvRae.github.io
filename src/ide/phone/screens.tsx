import { type CSSProperties, useEffect, useRef, useState } from "react";
import VibeRole from "../../components/VibeRole.tsx";
import type { IconType } from "react-icons";
import {
    MdCalendarToday,
    MdChevronRight,
    MdCode,
    MdDarkMode,
    MdDownload,
    MdExpandMore,
    MdFormatQuote,
    MdImage,
    MdLightMode,
    MdOpenInNew,
    MdPlayArrow,
    MdSchedule,
    MdOutlineArchitecture,
    MdOutlineMail,
    MdOutlineRateReview,
    MdPlace,
    MdSchool,
    MdSend,
    MdShop,
    MdWorkspacePremium,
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
    MdInfoOutline,
    MdDeveloperMode,
    MdNumbers,
} from "react-icons/md";
import { FaGithub, FaLinkedin, FaMedium } from "react-icons/fa6";
import { AppIcon } from "../../components/ui.tsx";
import { about, asset, countryCount, resumeFileName, resumeUrl, currentRole, experience, profile, testimonials, yearsOfExperience } from "../../utils/content.ts";
import { useAvatarSwap } from "../../utils/useAvatarSwap.ts";
import { useLatestApk } from "../../utils/latestApk.ts";
import { APP_GROUPS, isAndroidProject, storeAppCount, PLATFORM_LABELS, type Project, projects, storeLabel, storeNote } from "../../utils/projects.ts";
import useContactForm from "../../utils/useContactForm.ts";
import { pascal } from "../tokens.ts";
import { APPS } from "../apps.ts";
import {
    AssistChip,
    Button,
    ButtonGroup,
    Card,
    FilterChip,
    IconButton,
    LeadingIcon,
    ListGroup,
    ListItem,
    OutlinedTextField,
    Screen,
    SectionHeader,
    Snackbar,
} from "./m3.tsx";
import { usePhone } from "./nav.ts";
import { Shape, ShapeIcon, VerifiedBadge } from "./shapes.tsx";
import { clipTo, type Tone, TONE_CLASS, TONES } from "./tones.ts";
import { SHAPE_NAMES, type ShapeName } from "../../utils/shapes.ts";
import { BUILD_TAPS, buildTapToast, type Shortcut, useLongPress } from "./eggs.ts";
import { WallpaperBackdrop } from "./you.tsx";
import { unlock } from "../../utils/achievements.ts";

const projectFileId = (project: Project) => `project-${pascal(project.name)}`;
const androidApps = projects.filter(isAndroidProject);
const otherProjects = projects.filter((p) => !isAndroidProject(p));
/** The run configuration of a project that has a web build, if any */
const runnableApp = (project: Project) => APPS.find((a) => a.id !== "kvrae" && a.launchFile === projectFileId(project));

/** Stagger index for m3x-item / m3x-pop */
const at = (i: number) => ({ "--i": i }) as CSSProperties;
/** Shapes and tones cycle through lists, so neighbours never look the same */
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
/** About's Build number row: the date of the site's latest commit */
const BUILD_NUMBER = __BUILD_DATE__ ? `kvrae.portfolio · ${__BUILD_DATE__}` : "kvrae.portfolio · dev build";

const skillIcon = (group: string) => SKILL_ICONS.find(([re]) => re.test(group))?.[1] ?? MdCode;

function ThemeToggle() {
    const { theme, toggleTheme } = usePhone();
    return <IconButton icon={theme === "dark" ? MdLightMode : MdDarkMode} label={theme === "dark" ? "Light theme" : "Dark theme"} onClick={toggleTheme} />;
}

/* ---------- Home (About.kt) ---------- */

/** Presses on these keep their own behaviour; a long press anywhere else on Home opens Wallpaper & style */
const HOME_LONG_PRESS_IGNORE = "button, a, input, textarea, select, label, [role=button], [role=switch]";

export function HomeScreen() {
    const { open, openWallpaper } = usePhone();
    const wallpaperPress = useLongPress<HTMLDivElement>(() => {
        window.getSelection()?.removeAllRanges();
        openWallpaper();
    }, { ignore: HOME_LONG_PRESS_IGNORE });
    const stats = [
        [`${yearsOfExperience}+`, "Years"],
        [String(storeAppCount), "My apps on stores"],
        [String(countryCount), "Countries"],
    ];
    const statShapes: ShapeName[] = ["cookie9", "flower", "sunny"];
    // Pixel avatar ("KvRae") or photo ("Karam Mannai"); the photo turns the hero Android green
    const { real, bind } = useAvatarSwap();

    return (
        <div className="h-full [-webkit-touch-callout:none]" data-home-wallpaper-press {...wallpaperPress}>
        <Screen title="KvRae" variant="center" actions={<ThemeToggle />} backdrop={<WallpaperBackdrop />} fab={{ icon: MdOutlineMail, label: "Contact me", onClick: () => open("manifest") }}>
            <div className={`avatar-tint relative flex flex-col items-center px-4 text-center ${real ? "android-tint" : ""}`}>
                {/* Shapes floating around the portrait */}
                <Shape name="flower" className="m3x-float absolute left-5 top-4 h-7 w-7 fill-tertiary-container" style={at(0)} />
                <Shape name="cookie4" className="m3x-float absolute right-6 top-16 h-5 w-5 fill-secondary-container" style={at(1)} />
                <Shape name="sunny" className="m3x-float absolute left-9 top-[92px] h-4 w-4 fill-primary/50" style={at(2)} />

                <button type="button" {...bind} aria-label={real ? "Show my avatar" : "Show my photo"} className="m3x-pop relative grid h-[108px] w-[108px] place-items-center rounded-full outline-none">
                    <Shape name="sunny" className="m3x-spin absolute inset-0 h-full w-full fill-primary" />
                    <img src={asset(about.avatar)} alt={about.alias} data-on={!real} className="avatar-swap absolute h-[88px] w-[88px] bg-primary-container object-cover" style={clipTo("cookie9")} />
                    <img src={asset(about.photo)} alt={about.fullName.trim()} data-on={real} className="avatar-swap absolute h-[88px] w-[88px] bg-primary-container object-cover" style={clipTo("cookie9")} />
                </button>
                <h2 className="m3x-headline m3x-item mt-2" style={at(1)} aria-live="polite">
                    <span className="avatar-name">
                        <span data-on={!real} aria-hidden={real}>{about.alias}<VerifiedBadge /></span>
                        <span data-on={real} aria-hidden={!real}>{about.fullName.trim()}<VerifiedBadge /></span>
                    </span>
                </h2>
                <p className="m3x-item m3-title-sm text-primary" style={at(2)}>
                    {/* The alias gets a joke title; the real name, the real one */}
                    <span className="avatar-name">
                        <span data-on={!real} aria-hidden={real}><VibeRole /></span>
                        <span data-on={real} aria-hidden={!real}>{currentRole?.role ?? about.role}</span>
                    </span>
                </p>
                <span className="m3x-item m3-label-md mt-2 inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-on-surface-variant" style={at(3)}>
                    <MdPlace size={13} className="text-primary" />
                    <span className="avatar-name">
                        <span data-on={!real} aria-hidden={real}>{about.aliasLocation}</span>
                        <span data-on={real} aria-hidden={!real}>{about.location}</span>
                    </span>
                </span>
                <ButtonGroup className="m3x-item mt-3 w-full max-w-[250px] compact:[&>*]:px-3" style={at(4)}>
                    <Button icon={MdDownload} href={resumeUrl} download={resumeFileName}>
                        Résumé
                    </Button>
                    <Button variant="tonal" icon={FaLinkedin} href={about.socials.linkedin}>
                        LinkedIn
                    </Button>
                </ButtonGroup>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1 px-3">
                {stats.map(([value, label], i) => (
                    <div key={label} className="m3x-item flex flex-col items-center" style={at(5 + i)}>
                        <ShapeIcon shape={statShapes[i]} tone={toneAt(i)} size={58}>
                            <span className="text-[21px] font-extrabold leading-none tracking-tight">{value}</span>
                        </ShapeIcon>
                        <p className="m3-label-md mt-1.5 text-center leading-tight text-on-surface-variant">{label}</p>
                    </div>
                ))}
            </div>

            <SectionHeader>About</SectionHeader>
            <Card className="mx-3 bg-surface-container! p-4">
                <p className="m3-body-md text-on-surface-variant">
                    {profile.summary}
                    {currentRole && <> Currently at {currentRole.company}.</>}
                </p>
            </Card>

            {/* My own apps, then the ones built for companies: one row each */}
            {APP_GROUPS.map((group) => (
            <div key={group.id}>
            <SectionHeader>{group.title}</SectionHeader>
            <div className="phone-scroll flex snap-x gap-2 overflow-x-auto px-3 pb-1">
                {group.apps.map((project) => (
                    <HomeAppCard key={project.name} project={project} />
                ))}
            </div>
            </div>
            ))}

            {otherProjects.length > 0 && (
                <>
                    <SectionHeader>More projects</SectionHeader>
                    <ListGroup>
                        {otherProjects.map((project) => (
                            <li key={project.name}>
                                <ListItem
                                    leading={<AppIcon name={project.name} icon={project.icon} size="sm" />}
                                    headline={project.name}
                                    supporting={<span className="line-clamp-1">{project.description}</span>}
                                    trailing={<MdChevronRight size={20} />}
                                    onClick={() => open(projectFileId(project))}
                                />
                            </li>
                        ))}
                    </ListGroup>
                </>
            )}

            <SectionHeader>Education</SectionHeader>
            <ListGroup>
                <li>
                    <ListItem
                        leading={<LeadingIcon icon={MdSchool} shape="flower" tone="tertiary" />}
                        headline={profile.education.degree}
                        supporting={profile.education.school}
                        trailing={<MdChevronRight size={20} />}
                        onClick={() => open("education")}
                    />
                </li>
            </ListGroup>

            <AppInfo />
        </Screen>
        </div>
    );
}

/** About this app: Build number (tap it 7 times) and, once unlocked, Developer options */
function AppInfo() {
    const { dev, setDev, toast, openDevOptions } = usePhone();
    const taps = useRef(0);
    const tapBuild = () => {
        if (dev.unlocked) return toast("No need, you are already a developer.");
        taps.current += 1;
        const message = buildTapToast(taps.current);
        if (message) toast(message);
        if (taps.current >= BUILD_TAPS) {
            taps.current = 0;
            setDev({ unlocked: true });
            unlock("developer");
        }
    };

    return (
        <>
            <SectionHeader>About this app</SectionHeader>
            <ListGroup>
                <li>
                    <ListItem leading={<LeadingIcon icon={MdInfoOutline} shape="squircle" tone="secondary" />} headline="Version" supporting="1.0 · made with Kotlin on the brain" />
                </li>
                {/* Tapping fast here is expected, so it never counts as rage clicking */}
                <li data-egg-calm>
                    <ListItem leading={<LeadingIcon icon={MdNumbers} shape="cookie4" tone="primary" />} headline="Build number" supporting={<span className="block truncate">{BUILD_NUMBER}</span>} onClick={tapBuild} />
                </li>
                {dev.unlocked && (
                    <li className="m3x-pop">
                        <ListItem
                            leading={<LeadingIcon icon={MdDeveloperMode} shape="sunny" tone="tertiary" />}
                            headline="Developer options"
                            supporting="Unlocked. Handle with care."
                            trailing={<MdChevronRight size={20} />}
                            onClick={openDevOptions}
                        />
                    </li>
                )}
            </ListGroup>
        </>
    );
}

/** An app on Home's rows: tap opens it, a long press shows its shortcuts */
function HomeAppCard({ project }: { project: Project }) {
    const { open, runApp, showCode, showShortcuts } = usePhone();
    const i = androidApps.indexOf(project);
    const playable = runnableApp(project);
    const longPress = useLongPress<HTMLButtonElement>((el) => {
        const items: Shortcut[] = [{ icon: MdInfoOutline, label: "App info", onClick: () => open(projectFileId(project)) }];
        if (playable) items.push({ icon: MdPlayArrow, label: "Run", onClick: () => runApp(playable.id) });
        items.push({ icon: MdCode, label: "See the code", onClick: () => showCode(projectFileId(project)) });
        showShortcuts(el, { title: project.name, items });
    });

    return (
        <button
            type="button"
            onClick={() => open(projectFileId(project))}
            {...longPress}
            className="m3-state m3x-press m3x-item flex w-[124px] shrink-0 snap-start select-none flex-col items-start rounded-[26px] bg-surface-container p-3 text-left [-webkit-touch-callout:none]"
            style={at(i)}
        >
            <span className="relative grid h-[60px] w-[60px] place-items-center">
                {project.isNew && <span className="new-badge m3-label-sm absolute -right-9 top-0 z-10 rounded-full bg-primary px-1.5 py-0.5 text-on-primary">New</span>}
                <Shape name={shapeAt(i)} className={`m3x-wiggle absolute inset-0 h-full w-full ${TONE_CLASS[toneAt(i)].fill}`} />
                <span className="relative">
                    <AppIcon name={project.name} icon={project.icon} size="sm" />
                </span>
            </span>
            <p className="m3x-title mt-2 w-full truncate text-[13.5px]">{project.name}</p>
            {playable ? (
                <span className="m3-label-sm mt-1 inline-flex items-center gap-0.5 rounded-full bg-tertiary-container py-0.5 pl-1 pr-2 text-on-tertiary-container">
                    <MdPlayArrow size={12} /> Try it here
                </span>
            ) : (
                <p className="m3-label-sm mt-1 w-full truncate text-on-surface-variant">{project.client ?? (project.playstore ? "On the store" : PLATFORM_LABELS[project.platform])}</p>
            )}
        </button>
    );
}

/* ---------- Work (Experience.kt) ---------- */

export function WorkScreen() {
    const [expanded, setExpanded] = useState<number | null>(0);

    return (
        <Screen title="Experience" subtitle={`${yearsOfExperience}+ years · ${countryCount} countries`} actions={<ThemeToggle />}>
            <ListGroup>
                {experience.map((job, i) => {
                    const open = expanded === i;
                    const current = /present/i.test(job.period);
                    return (
                        <li key={`${job.company}-${job.period}`} className={`m3x-item ${open ? "m3x-open" : ""}`} style={at(i)}>
                            <button
                                type="button"
                                onClick={() => setExpanded(open ? null : i)}
                                aria-expanded={open}
                                className="m3-state flex w-full flex-col px-3 py-3 text-left"
                            >
                                <span className="flex w-full items-center gap-2.5">
                                    <img
                                        src={asset(job.logoUrl)}
                                        alt=""
                                        className={`h-10 w-10 shrink-0 object-cover transition-transform duration-500 ${open ? "rotate-[-8deg] scale-105" : ""}`}
                                        style={clipTo(open ? "cookie9" : "squircle")}
                                        loading="lazy"
                                    />
                                    <span className="m3-label-sm flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 text-on-surface-variant">
                                        {job.period}
                                        {current && <span className="m3x-pop rounded-full bg-tertiary-container px-1.5 font-bold text-on-tertiary-container">Now</span>}
                                    </span>
                                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all duration-300 ${open ? "rotate-180 bg-primary text-on-primary" : "bg-surface-container-highest text-on-surface-variant"}`}>
                                        <MdExpandMore size={18} />
                                    </span>
                                </span>
                                <span className="m3x-title mt-2 block text-[14px]">{job.role}</span>
                                <span className="m3-body-md block text-on-surface-variant">{job.company}</span>
                            </button>
                            {open && (
                                <div className="m3-expand px-3 pb-4">
                                    {job.location && (
                                        <p className="m3-label-sm mb-1.5 flex items-center gap-1 text-on-surface-variant">
                                            <MdPlace size={12} /> {job.location}
                                        </p>
                                    )}
                                    {job.summary && <p className="m3-body-md mb-1.5 font-medium">{job.summary}</p>}
                                    <ul className="space-y-1.5">
                                        {job.description.map((point) => (
                                            <li key={point} className="m3-body-md flex gap-2 text-on-surface-variant">
                                                <Shape name="sunny" className="mt-[5px] h-2 w-2 shrink-0 fill-primary" />
                                                {point}
                                            </li>
                                        ))}
                                    </ul>
                                    {job.stack && (
                                        <div className="mt-2.5 flex flex-wrap gap-1">
                                            {job.stack.map((s, j) => (
                                                <span key={s} className="m3x-pop m3-label-sm rounded-[8px] bg-secondary-container px-2 py-0.5 text-on-secondary-container" style={at(j)}>
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ListGroup>
        </Screen>
    );
}

/* ---------- Skills (build.gradle.kts) ---------- */

export function SkillsScreen() {
    const [group, setGroup] = useState<string | null>(null);
    const groups = profile.skills.filter((g) => !group || g.group === group);
    const total = profile.skills.reduce((n, g) => n + g.items.length, 0);

    return (
        <Screen title="Skills" subtitle={`${total} skills in ${profile.skills.length} areas`} actions={<ThemeToggle />}>
            <div className="phone-scroll flex gap-2 overflow-x-auto px-3 pb-2">
                <FilterChip selected={group === null} onClick={() => setGroup(null)}>
                    All
                </FilterChip>
                {profile.skills.map((g) => (
                    <FilterChip key={g.group} selected={group === g.group} onClick={() => setGroup(group === g.group ? null : g.group)}>
                        {g.group}
                    </FilterChip>
                ))}
            </div>
            <div key={group ?? "all"} className="space-y-2 px-3 pt-2">
                {groups.map((g) => {
                    const i = profile.skills.indexOf(g);
                    return (
                        <Card key={g.group} className="m3x-item bg-surface-container! p-4" style={at(groups.indexOf(g))}>
                            <div className="flex items-center gap-3">
                                <ShapeIcon icon={skillIcon(g.group)} shape={shapeAt(i)} tone={toneAt(i)} size={38} />
                                <p className="m3x-title min-w-0 flex-1 text-[14px]">{g.group}</p>
                                <span className="m3-label-md rounded-full bg-surface-container-highest px-2 py-0.5 text-on-surface-variant">{g.items.length}</span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {g.items.map((item) => (
                                    <AssistChip key={item}>{item}</AssistChip>
                                ))}
                            </div>
                        </Card>
                    );
                })}
            </div>
        </Screen>
    );
}

/* ---------- Reviews (strings.xml) ---------- */

export function ReviewsScreen() {
    const { feedback } = usePhone();
    return (
        <Screen title="Reviews" subtitle="What people I've worked with say" actions={<ThemeToggle />} fab={{ icon: MdOutlineRateReview, label: "Leave feedback", onClick: feedback }}>
            <ul className="space-y-2.5 px-3">
                {testimonials.map((tm, i) => {
                    const featured = i === 0;
                    return (
                        <li key={`${tm.name}-${tm.date}`} className="m3x-item" style={at(i)}>
                            <div className={`rounded-[28px] p-4 ${featured ? "bg-primary-container text-on-primary-container" : "bg-surface-container text-on-surface"}`}>
                                <ShapeIcon icon={MdFormatQuote} shape={shapeAt(i + 3)} tone={featured ? "tertiary" : toneAt(i)} size={34} />
                                <p className={`mt-2 ${featured ? "text-[15px] font-medium leading-[22px]" : "m3-body-md"}`}>{tm.message}</p>
                                <div className="mt-3 flex items-center gap-2.5">
                                    <img src={asset(tm.image)} alt="" className="h-9 w-9 object-cover" style={clipTo(shapeAt(i))} loading="lazy" />
                                    <div>
                                        <p className="m3-title-sm font-bold">{tm.name}</p>
                                        <p className={`m3-body-sm ${featured ? "opacity-80" : "text-on-surface-variant"}`}>{tm.date}</p>
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </Screen>
    );
}

/* ---------- Contact (AndroidManifest.xml) ---------- */

export function ContactScreen() {
    const { sender, setSender, subject, setSubject, message, setMessage, status, submit } = useContactForm();
    const [snack, setSnack] = useState<string | null>(null);

    useEffect(() => {
        if (status.message) setSnack(status.message);
    }, [status]);

    useEffect(() => {
        if (!snack) return;
        const id = setTimeout(() => setSnack(null), 4000);
        return () => clearTimeout(id);
    }, [snack]);

    const links = [
        { href: `mailto:${about.contactEmail}`, icon: MdOutlineMail, label: "Email", value: about.contactEmail },
        { href: about.socials.linkedin, icon: FaLinkedin, label: "LinkedIn", value: "Connect with me" },
        { href: about.socials.github, icon: FaGithub, label: "GitHub", value: "See my code" },
        { href: profile.medium, icon: FaMedium, label: "Medium", value: "Read my articles" },
    ];

    return (
        <Screen title="Contact" subtitle="Usually replies within a day or two" actions={<ThemeToggle />} snackbar={snack && <Snackbar message={snack} onDismiss={() => setSnack(null)} />}>
            <ListGroup>
                {links.map(({ href, icon, label, value }, i) => (
                    <li key={label} className="m3x-item" style={at(i)}>
                        <ListItem
                            href={href}
                            leading={<LeadingIcon icon={icon} shape={shapeAt(i)} tone={toneAt(i)} />}
                            headline={label}
                            supporting={<span className="block truncate">{value}</span>}
                            trailing={href.startsWith("mailto:") ? undefined : <MdOpenInNew size={16} />}
                        />
                    </li>
                ))}
            </ListGroup>

            <SectionHeader>Send a message</SectionHeader>
            <Card className="m3x-item mx-3 bg-surface-container! p-4" style={at(4)}>
                <form onSubmit={submit} className="space-y-3.5">
                    <OutlinedTextField label="Your email" type="email" value={sender} onChange={setSender} labelClassName="bg-surface-container" />
                    <OutlinedTextField label="Subject" value={subject} onChange={setSubject} labelClassName="bg-surface-container" />
                    <OutlinedTextField label="Message" value={message} onChange={setMessage} multiline labelClassName="bg-surface-container" />
                    <Button type="submit" size="lg" icon={MdSend} disabled={status.kind === "sending"} className="w-full">
                        {status.kind === "sending" ? "Sending…" : "Send"}
                    </Button>
                </form>
            </Card>
        </Screen>
    );
}

/* ---------- App details (one per project file) ---------- */

export function AppDetailScreen({ project }: { project: Project }) {
    const { back, runApp } = usePhone();
    const shots = project.screenshots ?? [];
    // Apps with a web build can run on the emulator
    const runnable = runnableApp(project);
    const apk = useLatestApk(project.download);

    return (
        <Screen title={project.name} variant="small" onBack={back}>
            <div className="flex items-center gap-3 px-4 pt-2 compact:flex-col compact:items-start">
                <div className="m3x-pop relative grid h-[78px] w-[78px] shrink-0 place-items-center">
                    <Shape name="sunny" className="m3x-spin absolute inset-0 h-full w-full fill-primary-container" />
                    <span className="relative">
                        <AppIcon name={project.name} icon={project.icon} size="lg" />
                    </span>
                </div>
                <div className="min-w-0">
                    <h2 className="m3x-headline m3x-item text-[18px] leading-[23px] break-words" style={at(1)}>
                        {project.name}
                    </h2>
                    {/* Like a store listing's developer line: me for my own apps, the company for client work */}
                    <p className="m3x-item m3-label-lg text-primary" style={at(2)}>
                        {project.client ? `Built for ${project.client}` : about.fullName.trim()}
                    </p>
                    <span className="m3x-item mt-1 flex flex-wrap gap-1" style={at(3)}>
                        <span className="m3-label-sm rounded-full bg-surface-container-high px-2 py-0.5 text-on-surface-variant">{PLATFORM_LABELS[project.platform]}</span>
                        <span className="m3-label-sm rounded-full bg-secondary-container px-2 py-0.5 text-on-secondary-container">{project.client ? "Client app" : "Personal project"}</span>
                        {project.isNew && <span className="new-badge m3-label-sm rounded-full bg-primary px-2 py-0.5 text-on-primary">New</span>}
                    </span>
                </div>
            </div>

            <div className="m3x-item mt-4 flex flex-col gap-2 px-4" style={at(4)}>
                {runnable && (
                    <Button size="lg" icon={MdPlayArrow} onClick={() => runApp(runnable.id)} className="w-full">
                        Run it on this phone
                    </Button>
                )}
                {project.download && (
                    <Button variant={runnable ? "tonal" : "filled"} size={runnable ? "md" : "lg"} icon={MdDownload} href={apk} className="w-full">
                        Download APK
                    </Button>
                )}
                {project.playstore && (
                    <Button variant={runnable ? "tonal" : "filled"} size={runnable ? "md" : "lg"} icon={MdShop} href={project.playstore} className="w-full">
                        {storeLabel(project.playstore).replace(/^Get it on /, project.storeNote ? "" : "Install from ") + storeNote(project)}
                    </Button>
                )}
                {project.comingSoon && (
                    <p className="m3-label-lg flex items-center justify-center gap-1.5 rounded-full border border-dashed border-outline px-3 py-2 text-on-surface-variant">
                        <MdSchedule size={15} aria-hidden /> Coming soon to {project.comingSoon}
                    </p>
                )}
                {(project.github || project.link) && (
                    <ButtonGroup>
                        {project.github && (
                            <Button variant="tonal" icon={MdCode} href={project.github}>
                                Code
                            </Button>
                        )}
                        {project.link && (
                            <Button variant="tonal" icon={MdOpenInNew} href={project.link}>
                                Website
                            </Button>
                        )}
                    </ButtonGroup>
                )}
            </div>

            {shots.length > 0 ? (
                <div className="phone-scroll mt-4 flex snap-x gap-2 overflow-x-auto px-4">
                    {shots.map((src, i) => (
                        <img key={src} src={asset(src)} alt={`${project.name} screenshot ${i + 1}`} className="m3x-item h-64 shrink-0 snap-start rounded-[24px] object-cover" style={at(i)} loading="lazy" />
                    ))}
                </div>
            ) : (
                <Card className="mx-3 mt-4 flex h-28 flex-col items-center justify-center gap-2 bg-surface-container! text-on-surface-variant">
                    <ShapeIcon icon={MdImage} shape="flower" tone="secondary" size={40} />
                    <p className="m3-body-sm">Screenshots coming soon</p>
                </Card>
            )}

            <SectionHeader>About this app</SectionHeader>
            <Card className="mx-3 bg-surface-container! p-4">
                <p className="m3-title-sm text-on-surface">{project.description}</p>
                {project.summary && <p className="m3-body-md mt-1.5 text-on-surface-variant">{project.summary}</p>}
            </Card>

            {project.architecture && (
                <ListGroup className="mt-2">
                    <li>
                        <ListItem leading={<LeadingIcon icon={MdOutlineArchitecture} shape="cookie4" tone="tertiary" />} overline="Architecture" headline={project.architecture} />
                    </li>
                </ListGroup>
            )}

            <SectionHeader>Built with</SectionHeader>
            <div className="flex flex-wrap gap-1.5 px-4">
                {project.stack.map((s, i) => (
                    <span key={s} className="m3x-pop m3-label-lg rounded-[10px] bg-secondary-container px-2.5 py-1 text-on-secondary-container" style={at(i)}>
                        {s}
                    </span>
                ))}
            </div>
        </Screen>
    );
}

/* ---------- Education (Education.kt) ---------- */

export function EducationScreen() {
    const { back } = usePhone();
    const e = profile.education;
    const rows: [IconType, string, string, string?][] = [
        [MdCalendarToday, "Period", e.period],
        [MdPlace, "Location", e.location],
        ...(e.note ? [[MdWorkspacePremium, "Distinction", e.note] as [IconType, string, string]] : []),
        [MdTranslate, "Languages", profile.languages.map((l) => l.language).join(" · "), profile.languages.map((l) => `${l.language}: ${l.level.toLowerCase()}`).join(", ")],
    ];

    return (
        <Screen title="Education" variant="small" onBack={back}>
            <div className="m3x-pop relative mx-3 mt-2 overflow-hidden rounded-[28px] bg-primary-container p-5 text-on-primary-container">
                <Shape name="flower" className="m3x-spin absolute -right-10 -top-10 h-40 w-40 fill-on-primary-container/10" />
                <Shape name="cookie4" className="m3x-spin-rev absolute -bottom-6 right-10 h-16 w-16 fill-on-primary-container/10" />
                <ShapeIcon icon={MdSchool} shape="cookie4" tone="tertiary" size={50} className="relative" />
                <h2 className="m3x-title relative mt-3 text-[17px] leading-[22px]">{e.degree}</h2>
                <p className="m3-body-md relative mt-1 opacity-90">{e.school}</p>
            </div>
            <ListGroup className="mt-3">
                {rows.map(([icon, overline, headline, supporting], i) => (
                    <li key={overline} className="m3x-item" style={at(i + 1)}>
                        <ListItem
                            leading={<LeadingIcon icon={icon} shape={shapeAt(i)} tone={toneAt(i)} />}
                            overline={overline}
                            headline={<span className="whitespace-normal">{headline}</span>}
                            supporting={supporting}
                        />
                    </li>
                ))}
            </ListGroup>
        </Screen>
    );
}
