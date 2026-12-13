// Late-night mode: between 00:00 and 04:59 in the visitor's local time (or with ?latenight in the URL, to try it)
// the IDE asks "Ship it or sleep?", the Profile's cat pointer gets sleepy and Logcat ends on a warning.

export const isLateNight = (now = new Date()) =>
    now.getHours() < 5 || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("latenight"));

/** "03:12": the local time, 24-hour */
export const clockTime = (now = new Date()) => `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

const GREETED_KEY = "kvrae-latenight-greeted"; // session: the IDE already asked

/** The IDE greets once per session */
export const shouldGreetLateNight = () => isLateNight() && !sessionStorage.getItem(GREETED_KEY);
export const markLateNightGreeted = () => sessionStorage.setItem(GREETED_KEY, "1");
