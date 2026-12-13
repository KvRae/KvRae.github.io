import { useEffect, useRef } from "react";

/* ---------- Friday deploys ---------- */

const FRIDAY_OK_KEY = "kvrae-friday-shipped"; // session: "Ship it anyway" was picked

/** Friday in the visitor's local time, or any day with ?friday in the URL (to try it) */
export const isFriday = () => new Date().getDay() === 5 || new URLSearchParams(window.location.search).has("friday");
/** Ask before a Run: on a Friday, until the visitor ships once this session */
export const shouldAskFriday = () => isFriday() && !sessionStorage.getItem(FRIDAY_OK_KEY);
export const confirmFriday = () => sessionStorage.setItem(FRIDAY_OK_KEY, "1");

/* ---------- Konami code ---------- */

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
const TYPING = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

/** Calls onCode each time ↑↑↓↓←→←→BA is typed (keys pressed in text fields don't count) */
export function useKonami(onCode: () => void) {
    const ref = useRef(onCode);
    useEffect(() => {
        ref.current = onCode;
    });
    useEffect(() => {
        let at = 0;
        const onKey = (e: KeyboardEvent) => {
            if (e.target instanceof Element && e.target.closest(TYPING)) return;
            const key = e.key.toLowerCase();
            if (key === KONAMI[at]) at++;
            // Up up up… still counts as the first two ups
            else at = key === "arrowup" ? (at === 2 ? 2 : 1) : 0;
            if (at === KONAMI.length) {
                at = 0;
                ref.current();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);
}

// Karam's birthday screen (BirthdayScreen.tsx)
const BIRTHDAY_SEEN_KEY = "kvrae-birthday-seen"; // session: the birthday screen was shown

/** June 8 (the visitor's local date), or any day with ?birthday in the URL, once per session */
export const shouldShowBirthday = () => {
    const now = new Date();
    const today = (now.getMonth() === 5 && now.getDate() === 8) || new URLSearchParams(window.location.search).has("birthday");
    return today && !sessionStorage.getItem(BIRTHDAY_SEEN_KEY);
};
export const markBirthdaySeen = () => sessionStorage.setItem(BIRTHDAY_SEEN_KEY, "1");
