import { about, countryCount, currentRole, experience, profile, yearsOfExperience } from "../utils/content.ts";
import { APP_GROUPS, ownerLabel, storeAppCount } from "../utils/projects.ts";

/*
 * What the intro reel says, all derived from src/data, so the reel follows the profile when the JSON changes.
 * Only the few lines that tell the story (the offline demo, scene titles) are written here.
 */

export const HOMEPAGE = __HOMEPAGE__.replace(/^https?:\/\//, "").replace(/\/$/, "");

const firstSentence = (s: string) => s.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? s;

/** "I build Android apps that keep working when the network doesn't." */
export const MISSION = firstSentence(profile.summary);
const missionWords = MISSION.split(" ");
const when = missionWords.findIndex((w) => w.toLowerCase() === "when");
/** The words from "when" on get the marker (the last four if there's no "when") */
export const MISSION_HIGHLIGHT_FROM = when > 0 ? when : Math.max(0, missionWords.length - 4);

/** The offline demo on the phone: what the apps keep doing with no network (from about.aboutMe) */
export const OFFLINE_ROWS = [
    { label: "Saved, encrypted on the phone", tech: "SQLCipher" },
    { label: "Changes wait to sync", tech: "PowerSync" },
    { label: "Maps and routes keep working", tech: "MapLibre · Valhalla" },
    { label: "Live audio & video", tech: "LiveKit" },
];

const startYear = (period: string) => Number(period.match(/\d{4}/)?.[0]);
export const SINCE = Math.min(...experience.map((e) => startYear(e.period)));

export const STATS = [
    { to: yearsOfExperience, suffix: "+", label: "Years of experience" },
    { to: storeAppCount, suffix: "", label: "My apps on stores" },
    { to: countryCount, suffix: "", label: "Countries worked with" },
];

/** Countries of the teams, oldest first ("Paris, Île-de-France, France" → France) */
export const COUNTRIES = [
    ...new Set(
        [...experience]
            .reverse()
            .flatMap((e) => (e.location ? [e.location.split(",").pop()!.trim()] : []))
    ),
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "May 2021 – Dec 2022" → months since year 0 of its start */
const startMonth = (period: string) => {
    const m = period.match(/([A-Za-z]{3})[a-z]*\s+(\d{4})/);
    return m ? Number(m[2]) * 12 + Math.max(0, MONTHS.indexOf(m[1].toLowerCase())) : 0;
};

/** The jobs on a time axis, oldest first */
export const JOURNEY = [...experience].reverse().map((e) => ({
    company: e.company,
    role: e.role,
    logo: e.logoUrl,
    year: startYear(e.period),
    month: startMonth(e.period),
    current: e === currentRole,
}));
const now = new Date();
export const NOW_MONTH = now.getFullYear() * 12 + now.getMonth();

/** The Android apps in the site's two groups (my own, then built for companies) */
export const APPS = APP_GROUPS.flatMap((g) =>
    g.apps.map((p) => ({
        name: p.name,
        group: g.title,
        description: p.description,
        owner: ownerLabel(p),
        icon: p.icon,
        stack: p.stack.slice(0, 4),
        screens: (p.screenshots ?? []).slice(0, 2),
    }))
);

/** The three headline technologies, then the rest of the toolbox around them */
export const STACK_HEADLINE = ["Kotlin", "Jetpack Compose", "Kotlin Multiplatform"];
const offline = profile.skills.find((g) => /offline/i.test(g.group))?.items ?? [];
/** Up to 14 around the title (more would crowd the ring), alternating architecture, offline/realtime and the rest */
const sources = [["Hilt", "Coroutines & Flow", "Material 3 Expressive"], offline, about.skills].map((list) => list.filter((s) => !STACK_HEADLINE.includes(s)));
export const STACK_CLOUD = [
    ...new Set(Array.from({ length: Math.max(...sources.map((l) => l.length)) }, (_, i) => sources.map((l) => l[i])).flat().filter((s): s is string => Boolean(s))),
].slice(0, 14);
/** "Offline-first, Real-time & Secure Mobile Apps" from the headline */
export const STACK_TAGLINE = profile.headline.split("|").map((s) => s.trim()).find((s) => /offline/i.test(s)) ?? "";

const handle = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
export const SOCIALS = { github: handle(about.socials.github), linkedin: handle(about.socials.linkedin) };

export const NAME = about.fullName.trim();
export const ROLE = currentRole?.role ?? about.role;
export const COMPANY = currentRole?.company;

/** Every image the reel shows, preloaded before it plays (and before the export renders a frame) */
export const REEL_IMAGES = [about.avatar, about.photo, ...JOURNEY.map((j) => j.logo), ...APPS.flatMap((a) => [a.icon, ...a.screens])].filter(
    (s): s is string => Boolean(s)
);
