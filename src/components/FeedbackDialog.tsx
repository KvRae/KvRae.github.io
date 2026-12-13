import { type FormEvent, useEffect, useRef, useState } from "react";
import { MdCheck, MdClose, MdSend } from "react-icons/md";
import { OutlinedTextField } from "../ide/phone/m3.tsx";
import { RATINGS, sendFeedback, TOPICS } from "../utils/feedback.ts";
import { spawnRipple } from "../utils/ripple.ts";
import { unlock } from "../utils/achievements.ts";
import { initials, useFeedbackPhoto } from "../utils/feedbackPhoto.ts";
import { shapePath } from "../utils/shapes.ts";
import { Shape } from "../ide/phone/shapes.tsx";

interface FeedbackDialogProps {
    theme: "dark" | "light";
    onClose: () => void;
}

type Status = "idle" | "sending" | "sent" | "error";

/** Material 3 feedback dialog: emoji rating, topic chips, message, optional name/email/GitHub with a photo preview (utils/feedbackPhoto.ts). Sent by email (utils/feedback.ts). */
export default function FeedbackDialog({ theme, onClose }: FeedbackDialogProps) {
    const [rating, setRating] = useState<number | null>(null);
    const [topic, setTopic] = useState<string | null>(null);
    const [message, setMessage] = useState("");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [allowPublic, setAllowPublic] = useState(false);
    const [github, setGithub] = useState("");
    const photo = useFeedbackPhoto(github, email);
    const [trap, setTrap] = useState(""); // honeypot: people never see it, bots fill it
    const [status, setStatus] = useState<Status>("idle");
    const [error, setError] = useState<string | null>(null);
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        dialogRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    useEffect(() => {
        if (status !== "sent") return;
        const id = setTimeout(onClose, 3500);
        return () => clearTimeout(id);
    }, [status, onClose]);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (status === "sending") return;
        if (message.trim().length < 3) {
            setError("Please write a few words.");
            return;
        }
        setError(null);
        if (trap) {
            setStatus("sent");
            return;
        }
        setStatus("sending");
        try {
            await sendFeedback({ rating, topic, message, name, email, allowPublic, github, photo: photo.url, photoSource: photo.source });
            setStatus("sent");
            unlock("two-cents");
        } catch (err) {
            console.error(err);
            setStatus("error");
            setError("Couldn't send it. Please try again in a moment.");
        }
    };

    const selected = RATINGS.find((r) => r.value === rating);

    return (
        <div
            className={`${theme === "dark" ? "m3-dark" : "m3-light"} fixed inset-0 z-[55] grid place-items-center overflow-y-auto bg-black/50 p-4`}
            onClick={onClose}
            onPointerDown={spawnRipple}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="feedback-title"
                tabIndex={-1}
                className="m3-dialog relative w-full max-w-md rounded-[28px] bg-surface-container-high p-6 text-on-surface shadow-2xl outline-none"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="m3-state absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-on-surface-variant"
                >
                    <MdClose size={22} />
                </button>

                {status === "sent" ? (
                    <div className="flex flex-col items-center py-6 text-center">
                        <span className="feedback-check grid h-20 w-20 place-items-center rounded-full bg-tertiary-container text-on-tertiary-container">
                            <MdCheck size={44} />
                        </span>
                        <h2 id="feedback-title" className="mt-5 text-2xl">Thank you!</h2>
                        <p className="mt-2 text-sm text-on-surface-variant">Your feedback is on its way to Karam. It really helps.</p>
                        <button type="button" onClick={onClose} className="m3-state mt-6 h-10 rounded-full px-6 text-sm font-medium text-primary">
                            Close
                        </button>
                    </div>
                ) : (
                    <form onSubmit={submit} noValidate>
                        <h2 id="feedback-title" className="pr-10 text-2xl">Share your feedback</h2>
                        <p className="mt-1 text-sm text-on-surface-variant">What did you think of the portfolio? Anything goes, it only takes a minute.</p>

                        {/* Rating */}
                        <div className="mt-5" role="radiogroup" aria-label="How do you like it?">
                            <div className="flex justify-between gap-1">
                                {RATINGS.map((r) => {
                                    const active = rating === r.value;
                                    return (
                                        <button
                                            key={r.value}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            aria-label={r.label}
                                            title={r.label}
                                            onClick={() => setRating(active ? null : r.value)}
                                            className={`m3-state grid h-14 w-14 place-items-center rounded-2xl text-3xl transition-[transform,background-color,filter,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                                                active
                                                    ? "scale-110 bg-secondary-container"
                                                    : rating === null
                                                      ? "hover:scale-110"
                                                      : "opacity-50 grayscale hover:scale-105 hover:opacity-80 hover:grayscale-0"
                                            }`}
                                        >
                                            <span aria-hidden>{r.emoji}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="mt-2 h-5 text-center text-sm font-medium text-primary" aria-live="polite">{selected?.label ?? ""}</p>
                        </div>

                        {/* Topic */}
                        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="What is it about?">
                            {TOPICS.map((t) => {
                                const active = topic === t;
                                return (
                                    <button
                                        key={t}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setTopic(active ? null : t)}
                                        className={`m3-state inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${
                                            active ? "bg-secondary-container pl-2 text-on-secondary-container" : "border border-outline text-on-surface-variant"
                                        }`}
                                    >
                                        {active && <MdCheck size={18} />}
                                        {t}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-5 space-y-4">
                            <OutlinedTextField
                                label="Your feedback"
                                value={message}
                                onChange={(value) => {
                                    setMessage(value);
                                    if (error && value.trim().length >= 3) setError(null);
                                }}
                                multiline labelClassName="bg-surface-container-high" />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <OutlinedTextField label="Name (optional)" value={name} onChange={setName} labelClassName="bg-surface-container-high" />
                                <OutlinedTextField label="Email (optional)" type="email" value={email} onChange={setEmail} labelClassName="bg-surface-container-high" />
                            </div>
                            <div className="flex items-center gap-4">
                                <PhotoPreview url={photo.url} name={name} checking={photo.checking} />
                                <div className="min-w-0 flex-1">
                                    <OutlinedTextField label="GitHub username (optional)" value={github} onChange={setGithub} labelClassName="bg-surface-container-high" />
                                    <p className="mt-1.5 text-xs text-on-surface-variant" aria-live="polite" data-feedback-photo={photo.source ?? "none"}>
                                        {photo.checking
                                            ? "Looking for your photo…"
                                            : photo.source === "github"
                                              ? "Using your GitHub photo."
                                              : photo.source === "gravatar"
                                                ? "Using your Gravatar photo (from your email)."
                                                : "For your photo on the review. Or we'll try your email's Gravatar."}
                                    </p>
                                </div>
                            </div>
                            <input
                                type="text"
                                tabIndex={-1}
                                autoComplete="off"
                                value={trap}
                                onChange={(e) => setTrap(e.target.value)}
                                className="hidden"
                                aria-hidden
                            />
                            <label className="flex cursor-pointer items-start gap-3 text-sm text-on-surface-variant">
                                <input type="checkbox" checked={allowPublic} onChange={(e) => setAllowPublic(e.target.checked)} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--color-primary)]" />
                                You can show this on the site as a review
                            </label>
                        </div>

                        {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}

                        <div className="mt-6 flex justify-end gap-2">
                            <button type="button" onClick={onClose} className="m3-state h-10 rounded-full px-4 text-sm font-medium text-primary">
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={status === "sending"}
                                className="m3-state inline-flex h-10 items-center gap-2 rounded-full bg-primary pl-4 pr-6 text-sm font-medium text-on-primary shadow-sm disabled:opacity-50"
                            >
                                <MdSend size={18} /> {status === "sending" ? "Sending…" : "Send"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

/** The reviewer's photo in the review's expressive shape, or their initials on a tonal shape */
function PhotoPreview({ url, name, checking }: { url: string | null; name: string; checking: boolean }) {
    return (
        <span className={`feedback-photo relative grid h-16 w-16 shrink-0 place-items-center text-on-secondary-container ${checking ? "is-checking" : ""}`} aria-hidden>
            {url ? (
                <svg key={url} viewBox="0 0 200 200" className="feedback-photo-img h-full w-full">
                    <clipPath id="feedback-photo-clip">
                        <path d={shapePath("cookie9")} />
                    </clipPath>
                    <image href={url} width="200" height="200" preserveAspectRatio="xMidYMid slice" clipPath="url(#feedback-photo-clip)" />
                </svg>
            ) : (
                <>
                    <Shape name="cookie9" className="feedback-photo-shape absolute inset-0 h-full w-full fill-secondary-container" />
                    <span className="relative text-lg font-bold">{initials(name)}</span>
                </>
            )}
        </span>
    );
}
