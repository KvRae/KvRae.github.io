import { useEffect, useState } from "react";

/*
 * A photo for the person leaving feedback, without uploading anything (EmailJS's free plan has no attachments, and
 * mail apps block inline images): a link to a picture that is already online, sent as text in the email.
 * Their GitHub avatar if they give a username, else their Gravatar if they give an email (looked up by its SHA-256,
 * the email itself never leaves the browser for it), else nothing and the review shows their initials.
 */

/** "octocat", "@octocat" or "github.com/octocat" → "octocat"; anything else → "" */
export function githubUser(input: string) {
    const name = input
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/^(www\.)?github\.com\//i, "")
        .replace(/^@/, "")
        .replace(/\/.*$/, "");
    return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(name) ? name : "";
}

const githubPhoto = (user: string) => `https://github.com/${user}.png?size=200`;

const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

async function gravatarPhoto(email: string) {
    const bytes = new TextEncoder().encode(email.trim().toLowerCase());
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
    // d=404: no picture means a failed load, so the form falls back to initials instead of a generic face
    return `https://gravatar.com/avatar/${hex}?s=200&d=404`;
}

/** Resolves to the URL if the picture loads, null if it doesn't */
function probe(url: string) {
    return new Promise<string | null>((resolve) => {
        const img = new Image();
        img.referrerPolicy = "no-referrer";
        img.onload = () => resolve(url);
        img.onerror = () => resolve(null);
        img.src = url;
    });
}

export type PhotoSource = "github" | "gravatar" | null;

/**
 * The photo for a GitHub username and an email, checked after the visitor stops typing (600 ms): GitHub first, then
 * Gravatar. `url` is only set once the picture has actually loaded.
 */
export function useFeedbackPhoto(github: string, email: string) {
    const [photo, setPhoto] = useState<{ url: string | null; source: PhotoSource; checking: boolean }>({ url: null, source: null, checking: false });

    useEffect(() => {
        const user = githubUser(github);
        const mail = looksLikeEmail(email) ? email : "";
        let cancelled = false;
        if (!user && !mail) {
            const id = setTimeout(() => setPhoto({ url: null, source: null, checking: false }), 0);
            return () => clearTimeout(id);
        }
        const id = setTimeout(async () => {
            setPhoto((p) => ({ ...p, checking: true }));
            let url: string | null = null;
            let source: PhotoSource = null;
            if (user) {
                url = await probe(githubPhoto(user));
                if (url) source = "github";
            }
            if (!url && mail && crypto.subtle) {
                url = await probe(await gravatarPhoto(mail));
                if (url) source = "gravatar";
            }
            if (!cancelled) setPhoto({ url, source, checking: false });
        }, 600);
        return () => {
            cancelled = true;
            clearTimeout(id);
        };
    }, [github, email]);

    return photo;
}

/** "Ada Lovelace" → "AL", "" → "?" */
export function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
