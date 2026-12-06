import { about, experience, profile, testimonials } from "../utils/content.ts";
import { pascal } from "./tokens.ts";
import { FILES } from "./files.tsx";
import { projects } from "../utils/projects.ts";

export type SearchKind = "File" | "Experience" | "Project" | "Skill" | "Testimonial" | "Contact";

export interface SearchItem {
    kind: SearchKind;
    title: string;
    detail: string;
    fileId: string;
    /** Lower-cased text the query is matched against */
    haystack: string;
}

const item = (kind: SearchKind, title: string, detail: string, fileId: string, extra = ""): SearchItem => ({
    kind,
    title,
    detail,
    fileId,
    haystack: `${title} ${detail} ${extra}`.toLowerCase(),
});

/** Everything searchable, each result pointing at the file that shows it. */
export const SEARCH_INDEX: SearchItem[] = [
    ...FILES.map((f) => item("File", f.name, [...f.dir, f.name].join(" / ") || f.name, f.id)),
    ...experience.map((job) =>
        item("Experience", `${job.role} @ ${job.company}`, job.period, "experience", [job.summary, ...job.description, ...(job.stack ?? []), job.location].filter(Boolean).join(" "))
    ),
    ...projects.map((p) => item("Project", p.name, p.stack.join(", "), `project-${pascal(p.name)}`, p.description)),
    ...profile.skills.flatMap((group) => group.items.map((skill) => item("Skill", skill, group.group, "gradle"))),
    item("Skill", profile.education.degree, profile.education.school, "education", profile.education.note),
    ...profile.certifications.map((c) => item("Skill", c, "Certification", "education")),
    ...profile.languages.map((l) => item("Skill", l.language, l.level, "education")),
    ...testimonials.map((t) => item("Testimonial", t.name, t.message, "strings")),
    item("Contact", "Send me a message", about.contactEmail, "manifest", "email contact hire linkedin github medium"),
];

/** Case-insensitive match on every word of the query; titles that start with the query rank first. */
export function search(query: string, limit = 12): SearchItem[] {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_INDEX.filter((i) => i.kind === "File").slice(0, limit);
    const words = q.split(/\s+/);
    return SEARCH_INDEX.filter((i) => words.every((w) => i.haystack.includes(w)))
        .map((i) => ({ i, score: i.title.toLowerCase().startsWith(q) ? 0 : i.title.toLowerCase().includes(q) ? 1 : 2 }))
        .sort((a, b) => a.score - b.score)
        .slice(0, limit)
        .map(({ i }) => i);
}
