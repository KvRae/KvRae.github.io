import { SectionHeading } from "../components/ui.tsx";
import { asset, testimonials } from "../utils/content.ts";

export default function Testimonials() {
    return (
        <section id="testimonials" className="border-y border-outline-variant/60 bg-surface-container-low">
            <div className="mx-auto max-w-6xl px-5 py-20">
                <SectionHeading eyebrow="// testimonials" title="What collaborators say" />
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {testimonials.map((t) => (
                        <li key={`${t.name}-${t.date}`} className="flex flex-col rounded-3xl border border-outline-variant bg-surface-container p-6">
                            <p className="flex-1 leading-relaxed text-on-surface">“{t.message}”</p>
                            <div className="mt-5 flex items-center gap-3">
                                <img src={asset(t.image)} alt="" className="h-10 w-10 rounded-full border border-outline object-cover" loading="lazy" />
                                <div>
                                    <p className="text-sm font-semibold">{t.name}</p>
                                    <p className="text-xs text-on-surface-variant">{t.date}</p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
