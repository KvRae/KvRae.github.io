import { FiAward } from "react-icons/fi";
import { Chip, SectionHeading } from "../components/ui.tsx";
import { profile } from "../utils/content.ts";

export default function Skills() {
    const { education } = profile;

    return (
        <section id="skills" className="mx-auto max-w-6xl px-5 py-20">
            <SectionHeading eyebrow="// skills" title="Toolbox" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {profile.skills.map((group) => (
                    <div key={group.group} className="rounded-3xl border border-outline-variant bg-surface-container p-6">
                        <h3 className="mb-4 font-semibold">{group.group}</h3>
                        <div className="flex flex-wrap gap-2">
                            {group.items.map((item) => <Chip key={item}>{item}</Chip>)}
                        </div>
                    </div>
                ))}

                <div className="rounded-3xl bg-primary-container p-6 text-on-primary-container">
                    <FiAward size={22} className="mb-3" />
                    <h3 className="font-semibold">{education.degree}</h3>
                    <p className="mt-1 text-sm opacity-90">{education.school}</p>
                    <p className="mt-3 font-mono text-xs opacity-80">
                        {education.period} · {education.location}
                    </p>
                    <p className="mt-1 text-sm font-medium">{education.note}</p>
                </div>
            </div>
        </section>
    );
}
