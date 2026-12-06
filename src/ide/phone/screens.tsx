import { useEffect, useState } from "react";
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
    MdOutlineArchitecture,
    MdOutlineMail,
    MdOutlineRateReview,
    MdPlace,
    MdSchool,
    MdSend,
    MdShop,
    MdWorkspacePremium,
    MdEmojiEvents,
    MdTranslate,
} from "react-icons/md";
import { FaGithub, FaLinkedin, FaMedium } from "react-icons/fa6";
import { AppIcon } from "../../components/ui.tsx";
import { about, asset, companyCount, resumeFileName, resumeUrl, currentRole, experience, profile, testimonials, yearsOfExperience } from "../../utils/content.ts";
import { isAndroidProject, PLATFORM_LABELS, type Project, projects, storeLabel } from "../../utils/projects.ts";
import useContactForm from "../../utils/useContactForm.ts";
import { pascal } from "../tokens.ts";
import { APPS } from "../apps.ts";
import {
    AssistChip,
    Button,
    Card,
    Divider,
    FilterChip,
    IconButton,
    LeadingIcon,
    ListItem,
    OutlinedTextField,
    Screen,
    SectionHeader,
    Snackbar,
} from "./m3.tsx";
import { usePhone } from "./nav.ts";

const projectFileId = (project: Project) => `project-${pascal(project.name)}`;
const androidApps = projects.filter(isAndroidProject);
const otherProjects = projects.filter((p) => !isAndroidProject(p));
const storeAppCount = projects.filter((p) => p.playstore).length;

function ThemeToggle() {
    const { theme, toggleTheme } = usePhone();
    return <IconButton icon={theme === "dark" ? MdLightMode : MdDarkMode} label={theme === "dark" ? "Light theme" : "Dark theme"} onClick={toggleTheme} />;
}

/* ---------- Home (About.kt) ---------- */

export function HomeScreen() {
    const { open } = usePhone();
    const stats = [
        [`${yearsOfExperience}+`, "Years"],
        [String(storeAppCount), "Live apps"],
        [String(companyCount), "Companies"],
    ];

    return (
        <Screen title="KvRae" variant="center" actions={<ThemeToggle />} fab={{ icon: MdOutlineMail, label: "Contact me", onClick: () => open("manifest") }}>
            <div className="flex flex-col items-center px-4 pt-3 text-center">
                <img src={asset(about.avatar)} alt="" className="h-20 w-20 rounded-full bg-primary-container object-cover" />
                <h2 className="m3-headline-sm mt-3">{about.fullName.trim()}</h2>
                <p className="m3-title-sm text-primary">{currentRole?.role ?? about.role}</p>
                <p className="m3-body-sm mt-1 inline-flex items-center gap-1 text-on-surface-variant">
                    <MdPlace size={13} /> {about.location}
                </p>
                <div className="mt-4 flex gap-2 compact:w-full compact:flex-col">
                    <Button icon={MdDownload} href={resumeUrl} download={resumeFileName}>Résumé</Button>
                    <Button variant="outlined" icon={FaLinkedin} href={about.socials.linkedin}>LinkedIn</Button>
                </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 px-4 compact:gap-1.5 compact:px-3">
                {stats.map(([value, label]) => (
                    <Card key={label} className="px-2 py-3 text-center compact:px-1">
                        <p className="m3-title-lg font-medium text-primary">{value}</p>
                        <p className="m3-label-sm truncate text-on-surface-variant compact:tracking-normal">{label}</p>
                    </Card>
                ))}
            </div>

            <SectionHeader>About</SectionHeader>
            <p className="m3-body-md px-4 text-on-surface-variant">
                {profile.summary}
                {currentRole && <> Currently at {currentRole.company}.</>}
            </p>

            <SectionHeader>My apps</SectionHeader>
            <div className="phone-scroll flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 pt-1">
                {androidApps.map((project) => (
                    <button
                        key={project.name}
                        type="button"
                        onClick={() => open(projectFileId(project))}
                        className="m3-state w-28 shrink-0 snap-start rounded-xl bg-surface-container-low p-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.3)]"
                    >
                        <AppIcon name={project.name} icon={project.icon} />
                        <p className="m3-title-sm mt-2 truncate">{project.name}</p>
                        <p className="m3-label-sm text-on-surface-variant">{project.playstore ? "On the store" : PLATFORM_LABELS[project.platform]}</p>
                    </button>
                ))}
            </div>

            {otherProjects.length > 0 && (
                <>
                    <SectionHeader>More projects</SectionHeader>
                    <ul>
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
                    </ul>
                </>
            )}

            <SectionHeader>Education</SectionHeader>
            <ListItem
                leading={<LeadingIcon icon={MdSchool} />}
                headline={profile.education.degree}
                supporting={profile.education.school}
                trailing={<MdChevronRight size={20} />}
                onClick={() => open("education")}
            />
        </Screen>
    );
}

/* ---------- Work (Experience.kt) ---------- */

export function WorkScreen() {
    const [expanded, setExpanded] = useState<number | null>(0);

    return (
        <Screen title="Experience" subtitle={`${experience.length} roles · ${yearsOfExperience}+ years`} actions={<ThemeToggle />}>
            <ul>
                {experience.map((job, i) => {
                    const open = expanded === i;
                    const current = /present/i.test(job.period);
                    return (
                        <li key={`${job.company}-${job.period}`}>
                            {i > 0 && <Divider inset />}
                            <button
                                type="button"
                                onClick={() => setExpanded(open ? null : i)}
                                aria-expanded={open}
                                className="m3-state flex w-full items-start gap-3 px-4 py-3 text-left"
                            >
                                <img src={asset(job.logoUrl)} alt="" className="mt-0.5 h-10 w-10 shrink-0 rounded-lg object-cover" loading="lazy" />
                                <span className="min-w-0 flex-1">
                                    <span className="m3-label-sm flex items-center gap-1.5 text-on-surface-variant">
                                        {job.period}
                                        {current && <span className="rounded-full bg-tertiary-container px-1.5 text-on-tertiary-container">Now</span>}
                                    </span>
                                    <span className="m3-title-md block [overflow-wrap:anywhere]">{job.role}</span>
                                    <span className="m3-body-md block text-on-surface-variant">{job.company}</span>
                                </span>
                                <MdExpandMore size={20} className={`mt-2 shrink-0 text-on-surface-variant transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                            </button>
                            {open && (
                                <div className="m3-expand pb-3 pl-[68px] pr-4 compact:pl-6">
                                    {job.location && <p className="m3-label-sm mb-1.5 flex items-center gap-1 text-on-surface-variant"><MdPlace size={12} /> {job.location}</p>}
                                    {job.summary && <p className="m3-body-md mb-1.5 font-medium">{job.summary}</p>}
                                    <ul className="space-y-1.5">
                                        {job.description.map((point) => (
                                            <li key={point} className="m3-body-md flex gap-2 text-on-surface-variant">
                                                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-primary" />
                                                {point}
                                            </li>
                                        ))}
                                    </ul>
                                    {job.stack && (
                                        <div className="mt-2 flex flex-wrap gap-1">
                                            {job.stack.map((s) => (
                                                <span key={s} className="m3-label-sm rounded-md bg-surface-container-high px-1.5 py-0.5 text-on-surface-variant">{s}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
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
            <div className="phone-scroll flex gap-2 overflow-x-auto px-4 pb-2">
                <FilterChip selected={group === null} onClick={() => setGroup(null)}>All</FilterChip>
                {profile.skills.map((g) => (
                    <FilterChip key={g.group} selected={group === g.group} onClick={() => setGroup(group === g.group ? null : g.group)}>
                        {g.group}
                    </FilterChip>
                ))}
            </div>
            <div key={group ?? "all"} className="m3-expand space-y-2.5 px-4 pt-2">
                {groups.map((g) => (
                    <Card key={g.group} variant="outlined" className="p-3">
                        <p className="m3-title-sm">{g.group}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {g.items.map((item) => <AssistChip key={item}>{item}</AssistChip>)}
                        </div>
                    </Card>
                ))}
            </div>
        </Screen>
    );
}

/* ---------- Reviews (strings.xml) ---------- */

export function ReviewsScreen() {
    const { feedback } = usePhone();
    return (
        <Screen
            title="Reviews"
            subtitle="What people I've worked with say"
            actions={<ThemeToggle />}
            fab={{ icon: MdOutlineRateReview, label: "Leave feedback", onClick: feedback }}
        >
            <ul className="space-y-2.5 px-4">
                {testimonials.map((tm) => (
                    <li key={`${tm.name}-${tm.date}`}>
                        <Card variant="elevated" className="p-4">
                            <MdFormatQuote size={22} className="text-primary" />
                            <p className="m3-body-md mt-1">{tm.message}</p>
                            <div className="mt-3 flex items-center gap-2.5">
                                <img src={asset(tm.image)} alt="" className="h-8 w-8 rounded-full object-cover" loading="lazy" />
                                <div>
                                    <p className="m3-title-sm">{tm.name}</p>
                                    <p className="m3-body-sm text-on-surface-variant">{tm.date}</p>
                                </div>
                            </div>
                        </Card>
                    </li>
                ))}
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
        <Screen
            title="Contact"
            subtitle="Usually replies within a day or two"
            actions={<ThemeToggle />}
            snackbar={snack && <Snackbar message={snack} onDismiss={() => setSnack(null)} />}
        >
            <ul>
                {links.map(({ href, icon, label, value }) => (
                    <li key={label}>
                        <ListItem
                            href={href}
                            leading={<LeadingIcon icon={icon} />}
                            headline={label}
                            supporting={<span className="block truncate">{value}</span>}
                            trailing={href.startsWith("mailto:") ? undefined : <MdOpenInNew size={16} />}
                        />
                    </li>
                ))}
            </ul>

            <SectionHeader>Send a message</SectionHeader>
            <form onSubmit={submit} className="space-y-3.5 px-4 pt-2">
                <OutlinedTextField label="Your email" type="email" value={sender} onChange={setSender} />
                <OutlinedTextField label="Subject" value={subject} onChange={setSubject} />
                <OutlinedTextField label="Message" value={message} onChange={setMessage} multiline />
                <Button type="submit" icon={MdSend} disabled={status.kind === "sending"} className="w-full">
                    {status.kind === "sending" ? "Sending…" : "Send"}
                </Button>
            </form>
        </Screen>
    );
}

/* ---------- App details (one per project file) ---------- */

export function AppDetailScreen({ project }: { project: Project }) {
    const { back, runApp } = usePhone();
    const shots = project.screenshots ?? [];
    // Apps with a web build can run on the emulator
    const runnable = APPS.find((a) => a.id !== "kvrae" && a.launchFile === `project-${pascal(project.name)}`);

    return (
        <Screen title={project.name} variant="small" onBack={back}>
            <div className="flex items-center gap-4 px-4 pt-2">
                <AppIcon name={project.name} icon={project.icon} size="lg" />
                <div className="min-w-0">
                    <h2 className="m3-headline-sm truncate">{project.name}</h2>
                    <p className="m3-label-lg text-primary">{about.fullName.trim()}</p>
                    <p className="m3-body-sm text-on-surface-variant">{PLATFORM_LABELS[project.platform]}</p>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 px-4">
                {runnable && (
                    <Button icon={MdPlayArrow} onClick={() => runApp(runnable.id)} className="w-full">
                        Run it on this phone
                    </Button>
                )}
                {project.playstore && (
                    <Button icon={MdShop} href={project.playstore} className="w-full">
                        {storeLabel(project.playstore).replace(/^Get it on /, "Install from ")}
                    </Button>
                )}
                {project.github && <Button variant="outlined" icon={MdCode} href={project.github} className="flex-1">Code</Button>}
                {project.link && <Button variant="outlined" icon={MdOpenInNew} href={project.link} className="flex-1">Website</Button>}
            </div>

            {shots.length > 0 ? (
                <div className="phone-scroll mt-4 flex snap-x gap-2 overflow-x-auto px-4">
                    {shots.map((src, i) => (
                        <img key={src} src={asset(src)} alt={`${project.name} screenshot ${i + 1}`} className="h-64 shrink-0 snap-start rounded-xl object-cover" loading="lazy" />
                    ))}
                </div>
            ) : (
                <Card className="mx-4 mt-4 flex h-32 flex-col items-center justify-center gap-1 text-on-surface-variant">
                    <MdImage size={24} />
                    <p className="m3-body-sm">Screenshots coming soon</p>
                </Card>
            )}

            <SectionHeader>About this app</SectionHeader>
            <p className="m3-body-md px-4 text-on-surface-variant">{project.description}</p>

            {project.architecture && (
                <ListItem leading={<LeadingIcon icon={MdOutlineArchitecture} />} overline="Architecture" headline={project.architecture} />
            )}

            <SectionHeader>Built with</SectionHeader>
            <div className="flex flex-wrap gap-1.5 px-4">
                {project.stack.map((s) => <AssistChip key={s}>{s}</AssistChip>)}
            </div>
        </Screen>
    );
}

/* ---------- Education (Education.kt) ---------- */

export function EducationScreen() {
    const { back } = usePhone();
    const e = profile.education;

    return (
        <Screen title="Education" variant="small" onBack={back}>
            <Card className="mx-4 mt-2 bg-primary-container! p-5 text-on-primary-container">
                <MdSchool size={28} />
                <h2 className="m3-title-lg mt-3 font-medium">{e.degree}</h2>
                <p className="m3-body-md mt-1 opacity-90">{e.school}</p>
            </Card>
            <ul className="mt-2">
                <li><ListItem leading={<LeadingIcon icon={MdCalendarToday} />} overline="Period" headline={e.period} /></li>
                <li><ListItem leading={<LeadingIcon icon={MdPlace} />} overline="Location" headline={e.location} /></li>
                {e.note && <li><ListItem leading={<LeadingIcon icon={MdWorkspacePremium} />} overline="Distinction" headline={e.note} /></li>}
                <li><ListItem leading={<LeadingIcon icon={MdWorkspacePremium} />} overline="Certification" headline={profile.certifications.join(", ")} /></li>
                <li>
                    <ListItem
                        leading={<LeadingIcon icon={MdTranslate} />}
                        overline="Languages"
                        headline={profile.languages.map((l) => l.language).join(" · ")}
                        supporting={profile.languages.map((l) => `${l.language}: ${l.level.toLowerCase()}`).join(", ")}
                    />
                </li>
                <li><ListItem leading={<LeadingIcon icon={MdEmojiEvents} />} overline="Awards" headline={profile.awards.join(", ")} /></li>
            </ul>
        </Screen>
    );
}
