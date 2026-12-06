import emailjs from "@emailjs/browser";
import { EMAIL_PUBLIC_KEY, EMAIL_SERVICE_ID, TESTM_TEMPLATE_ID } from "./consts.ts";

export const RATINGS = [
    { value: 1, emoji: "😞", label: "Not great" },
    { value: 2, emoji: "🙁", label: "Could be better" },
    { value: 3, emoji: "😐", label: "Okay" },
    { value: 4, emoji: "🙂", label: "Good" },
    { value: 5, emoji: "😍", label: "Love it" },
] as const;

export const TOPICS = ["The website", "My work", "Something's broken", "Other"] as const;

export interface Feedback {
    rating: number | null;
    topic: string | null;
    message: string;
    name: string;
    email: string;
    /** The visitor agrees it can be shown on the site as a review */
    allowPublic: boolean;
}

/**
 * Sends feedback by email through the retro site's testimonial template (params: name, message, image, date).
 * Nothing is published automatically: good reviews can be added to src/data/testimonials.json by hand.
 */
export async function sendFeedback(feedback: Feedback) {
    const rating = RATINGS.find((r) => r.value === feedback.rating);
    const details = [
        rating && `Rating: ${rating.value}/5 ${rating.emoji} (${rating.label})`,
        feedback.topic && `Topic: ${feedback.topic}`,
        feedback.email && `Reply to: ${feedback.email}`,
        `Can be shown on the site: ${feedback.allowPublic ? "yes" : "no"}`,
        `Page: ${window.location.href}`,
    ].filter(Boolean);

    await emailjs.send(
        EMAIL_SERVICE_ID,
        TESTM_TEMPLATE_ID,
        {
            name: feedback.name.trim() || "Anonymous visitor",
            message: `${feedback.message.trim()}\n\n---\n${details.join("\n")}`,
            image: "",
            date: new Date().toLocaleDateString("en-US"),
        },
        EMAIL_PUBLIC_KEY
    );
}
