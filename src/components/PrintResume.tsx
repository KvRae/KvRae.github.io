import { Fragment, type ReactNode, useEffect } from "react";
import { about, currentRole, experience, profile } from "../utils/content.ts";
import { isAndroidProject, type Project, projects, storeNote } from "../utils/projects.ts";
import { unlock } from "../utils/achievements.ts";

// The résumé the browser prints (Ctrl/Cmd+P or its menu), from either view: hidden on screen, and in print the only
// thing shown (egg2-print in index.css). Same content and order as the PDF (scripts/build-resume.mjs): ATS style,
// one column, standard section names, black text, real separators and bullets so a text reader keeps the order.

const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const plain = (t = "") => t.replace(/\s*→\s*/g, " to ");
const storeName = (url: string) => (url.includes("play.google.com") ? "Google Play" : "AppGallery");
const Sep = () => <span className="egg2-print-sep"> | </span>;

function joined(items: ReactNode[]) {
    return items.map((item, i) => (
        <Fragment key={i}>
            {i > 0 && <Sep />}
            {item}
        </Fragment>
    ));
}

function ProjectEntry({ p }: { p: Project }) {
    const links = [
        p.playstore && <a href={p.playstore}>{storeName(p.playstore) + storeNote(p)}</a>,
        p.link && <a href={p.link}>Website</a>,
        p.github && <a href={p.github}>Source code</a>,
    ].filter(Boolean);
    return (
        <article className="egg2-print-entry">
            <div className="egg2-print-row">
                <h3>
                    {p.name}
                    <Sep />
                    <span className="egg2-print-kind">
                        {p.description}
                        <Sep />
                        {p.client ? `Client: ${p.client}` : "Personal project"}
                    </span>
                </h3>
                {links.length > 0 && <span className="egg2-print-date">{joined(links)}</span>}
            </div>
            {p.summary && <p>{p.summary.split(/(?<=\.) /)[0]}</p>}
            <p className="egg2-print-tech">
                <strong>Technologies:</strong> {p.stack.join(", ")}
            </p>
        </article>
    );
}

export default function PrintResume() {
    useEffect(() => {
        const onPrint = () => unlock("paper-trail");
        window.addEventListener("beforeprint", onPrint);
        return () => window.removeEventListener("beforeprint", onPrint);
    }, []);
    const name = about.fullName.trim();
    const title = currentRole?.role ?? about.role;
    const edu = profile.education;
    const contact = [
        about.location,
        <a href={`mailto:${about.contactEmail}`}>{about.contactEmail}</a>,
        <a href={about.socials.linkedin}>{bare(about.socials.linkedin)}</a>,
        <a href={about.socials.github}>{bare(about.socials.github)}</a>,
        __HOMEPAGE__ && <a href={__HOMEPAGE__}>{bare(__HOMEPAGE__)}</a>,
    ].filter(Boolean);
    return (
        <div className="egg2-print">
            <header>
                <h1>{name}</h1>
                <p className="egg2-print-title">{title}</p>
                <p className="egg2-print-contact">{joined(contact)}</p>
            </header>

            <section>
                <h2>Summary</h2>
                <p>
                    {plain(profile.summary)} {profile.openTo}
                </p>
                <ul>
                    {profile.highlights.map((h) => {
                        const [label, rest] = h.split(/:\s(.+)/);
                        return (
                            <li key={h}>
                                {rest ? (
                                    <>
                                        <strong>{label}:</strong> {plain(rest)}
                                    </>
                                ) : (
                                    plain(h)
                                )}
                            </li>
                        );
                    })}
                </ul>
            </section>

            <section>
                <h2>Professional Experience</h2>
                {experience.map((job) => (
                    <article key={`${job.company}-${job.period}`} className="egg2-print-entry">
                        <div className="egg2-print-row">
                            <h3>
                                {job.role}
                                <Sep />
                                {job.company}
                            </h3>
                            <span className="egg2-print-date">{job.period}</span>
                        </div>
                        {job.location && <p className="egg2-print-meta">{job.location}</p>}
                        {job.summary && <p className="egg2-print-lead">{plain(job.summary)}</p>}
                        <ul>
                            {job.description.map((d) => (
                                <li key={d}>{plain(d)}</li>
                            ))}
                        </ul>
                        {job.stack && (
                            <p className="egg2-print-tech">
                                <strong>Technologies:</strong> {job.stack.join(", ")}
                            </p>
                        )}
                    </article>
                ))}
            </section>

            <section>
                <h2>Projects</h2>
                {[...projects.filter(isAndroidProject), ...projects.filter((p) => !isAndroidProject(p))].map((p) => (
                    <ProjectEntry key={p.name} p={p} />
                ))}
            </section>

            <section>
                <h2>Skills</h2>
                {profile.skills.map((g) => (
                    <p key={g.group} className="egg2-print-skill">
                        <strong>{g.group}:</strong> {g.items.join(", ")}
                    </p>
                ))}
            </section>

            <section>
                <h2>Education</h2>
                <article className="egg2-print-entry">
                    <div className="egg2-print-row">
                        <h3>{edu.degree}</h3>
                        <span className="egg2-print-date">{edu.period}</span>
                    </div>
                    <p>
                        {joined([edu.school, edu.location, edu.note].filter(Boolean))}
                    </p>
                </article>
            </section>

            <section>
                <h2>Languages</h2>
                <p>{profile.languages.map((l) => `${l.language} (${l.level})`).join(", ")}</p>
            </section>
        </div>
    );
}
