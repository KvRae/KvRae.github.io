import { FiExternalLink } from "react-icons/fi";
import { FaGithub } from "react-icons/fa6";
import { Chip, PlatformBadge } from "../components/ui.tsx";
import { isAndroidProject, projects } from "../utils/projects.ts";

const otherProjects = projects.filter((p) => !isAndroidProject(p));

export default function OtherProjects() {
    if (otherProjects.length === 0) return null;

    return (
        <section aria-labelledby="other-projects" className="mx-auto max-w-6xl px-5 pb-20">
            <h2 id="other-projects" className="mb-6 text-xl font-semibold">
                Beyond Android
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {otherProjects.map((p) => (
                    <li key={p.name} className="flex flex-col rounded-3xl border border-outline-variant bg-surface-container p-5">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="font-semibold">{p.name}</h3>
                            <PlatformBadge platform={p.platform} />
                        </div>
                        <p className="mt-2 flex-1 text-sm text-on-surface-variant">{p.description}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {p.stack.map((s) => <Chip key={s}>{s}</Chip>)}
                        </div>
                        <div className="mt-4 flex gap-4 text-sm">
                            {p.link && (
                                <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary">
                                    <FiExternalLink /> Site
                                </a>
                            )}
                            {p.github && (
                                <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary">
                                    <FaGithub /> Code
                                </a>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
