import aboutData from "../data/about.json";
import experienceData from "../data/experience.json";
import testimonialsData from "../data/testimonials.json";
import profileData from "../data/profile.json";
import toolsData from "../data/tools.json";
import { unlock } from "./achievements.ts";

export interface Experience {
    logoUrl: string;
    role: string;
    company: string;
    period: string;
    location?: string;
    /** One-line intro to the role */
    summary?: string;
    description: string[];
    /** Main technologies used in the role */
    stack?: string[];
}

/** Developer tools shown in the IDE's Profiler tab, grouped into lanes */
export interface ToolLane {
    id: string;
    label: string;
    /** Color token name, e.g. "syn-fn" (read as var(--color-…)) */
    color: string;
}
export interface Tool {
    name: string;
    lane: string;
    use: string;
    /** Companies (as in experience.json) or a plain context like "Everyday development" */
    where: string[];
}

export interface Testimonial {
    name: string;
    image: string;
    message: string;
    date: string;
}

export const about = aboutData;
export const profile = profileData;
export const toolLanes = toolsData.lanes as ToolLane[];
export const tools = toolsData.tools as Tool[];
export const experience = experienceData as Experience[];
export const testimonials = testimonialsData as Testimonial[];

/** Resolve a public/ path ("/img/x.png" or "img/x.png") against Vite's base, so it works under any deploy path. */
export const asset = (path: string) =>
    /^https?:\/\//.test(path) ? path : `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

/** Résumé PDF in public/, generated from this data by `npm run resume` */
export const resumeUrl = asset(about.resume);
export const resumeFileName = `${about.fullName.trim().replace(/\s+/g, "-")}-Resume.pdf`;

/** Download the résumé from code (the terminal's `resume` command) */
export const downloadResume = () => {
    const a = document.createElement("a");
    a.href = resumeUrl;
    a.download = resumeFileName;
    a.click();
    unlock("for-the-files");
};

export const currentRole = experience.find((e) => /present/i.test(e.period));

/** Whole years since `about.careerStart` ("Jul 2023", the first engineering role; earlier freelance and internships don't count). */
export const yearsOfExperience = (() => {
    const [mon, year] = about.careerStart.split(" ");
    const startMonth = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(mon.slice(0, 3)) / 3;
    const now = new Date();
    const months = (now.getFullYear() - Number(year)) * 12 + now.getMonth() - startMonth;
    return Math.max(1, Math.floor(months / 12));
})();

/** Countries of the teams worked with, from the jobs' locations ("Paris, Île-de-France, France" → France) */
export const countryCount = new Set(experience.flatMap((e) => (e.location ? [e.location.split(",").pop()!.trim()] : []))).size;
