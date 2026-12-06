import { type FormEvent, useState } from "react";
import emailjs from "@emailjs/browser";
import { about } from "./content.ts";
import { EMAIL_PUBLIC_KEY, EMAIL_SERVICE_ID, EMAIL_TEMPLATE_ID } from "./consts.ts";

export type ContactStatus = { kind: "idle" | "sending" | "success" | "error"; message?: string };

/** Contact form state + EmailJS send (same template and params as the retro portfolio). */
export default function useContactForm() {
    const [sender, setSender] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<ContactStatus>({ kind: "idle" });

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (status.kind === "sending") return;
        if (!sender || !subject || !message) {
            setStatus({ kind: "error", message: "Please fill in all fields." });
            return;
        }
        setStatus({ kind: "sending" });
        try {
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

    return { sender, setSender, subject, setSubject, message, setMessage, status, submit };
}
