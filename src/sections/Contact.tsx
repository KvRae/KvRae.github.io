import { type FormEvent, useState } from "react";
import emailjs from "@emailjs/browser";
import { FiMail, FiSend } from "react-icons/fi";
import { FaGithub, FaLinkedin, FaMedium } from "react-icons/fa6";
import { SectionHeading } from "../components/ui.tsx";
import { about, profile } from "../utils/content.ts";
import { EMAIL_PUBLIC_KEY, EMAIL_SERVICE_ID, EMAIL_TEMPLATE_ID } from "../utils/consts.ts";

type Status = { kind: "idle" | "sending" | "success" | "error"; message?: string };

const inputClass =
    "w-full rounded-2xl border border-outline bg-surface-container-high px-4 py-3 text-on-surface placeholder:text-on-surface-variant/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

export default function Contact() {
    const [sender, setSender] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<Status>({ kind: "idle" });

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (status.kind === "sending") return;
        if (!sender || !subject || !message) {
            setStatus({ kind: "error", message: "Please fill in all fields." });
            return;
        }

        setStatus({ kind: "sending" });
        try {
            // Same EmailJS template and params as the original portfolio's contact window
            await emailjs.send(
                EMAIL_SERVICE_ID,
                EMAIL_TEMPLATE_ID,
                { from_email: sender, to_email: about.contactEmail, subject, message },
                EMAIL_PUBLIC_KEY
            );
            setStatus({ kind: "success", message: "Message sent. I'll get back to you soon!" });
            setSender("");
            setSubject("");
            setMessage("");
        } catch (error) {
            console.error(error);
            setStatus({ kind: "error", message: "Couldn't send your message. Please try again or email me directly." });
        }
    };

    const links = [
        { href: `mailto:${about.contactEmail}`, label: about.contactEmail, icon: FiMail, external: false },
        { href: about.socials.linkedin, label: "LinkedIn", icon: FaLinkedin, external: true },
        { href: about.socials.github, label: "GitHub", icon: FaGithub, external: true },
        { href: profile.medium, label: "Medium", icon: FaMedium, external: true },
    ];

    return (
        <section id="contact" className="mx-auto max-w-6xl px-5 py-20">
            <div className="grid gap-12 lg:grid-cols-2">
                <div>
                    <SectionHeading eyebrow="// contact" title="Let's build your next Android app">
                        Hiring for an Android role or need help with a Kotlin/Compose project? Send a message or reach me directly.
                    </SectionHeading>
                    <ul className="space-y-2">
                        {links.map(({ href, label, icon: Icon, external }) => (
                            <li key={href}>
                                <a
                                    href={href}
                                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                    className="inline-flex items-center gap-3 rounded-full px-3 py-2 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
                                >
                                    <Icon className="text-primary" size={18} /> {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-outline-variant bg-surface-container p-6 sm:p-8">
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium">Your email</span>
                        <input type="email" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="you@company.com" className={inputClass} />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium">Subject</span>
                        <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Android role at …" className={inputClass} />
                    </label>
                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium">Message</span>
                        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} placeholder="Tell me about the project or role" className={`${inputClass} resize-none`} />
                    </label>

                    {status.message && (
                        <p role="status" className={`text-sm ${status.kind === "success" ? "text-primary" : "text-red-400"}`}>
                            {status.message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={status.kind === "sending"}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-on-primary transition hover:brightness-110 disabled:opacity-60"
                    >
                        <FiSend /> {status.kind === "sending" ? "Sending…" : "Send message"}
                    </button>
                </form>
            </div>
        </section>
    );
}
