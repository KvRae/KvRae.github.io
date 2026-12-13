import { ACHIEVEMENT_BY_ID, ACHIEVEMENT_EVENT, ACHIEVEMENT_TOTAL, type AchievementUnlock } from "./achievements.ts";
import { GOATCOUNTER_CODE } from "./consts.ts";
import { asset } from "./content.ts";

/*
 * Visitor stats with GoatCounter (free, no cookies, no personal data, so no consent banner): the dashboard at
 * https://<code>.goatcounter.com shows visits, where visitors come from (referring sites, countries), browsers and
 * screen sizes. The site counts:
 *   - views: /profile, /ide/<File.kt> (once per path per visit; the hash routes aren't page loads, so they are counted
 *     by hand from App.tsx's address-bar effect),
 *   - events: achievement/<id> for each unlock, achievement/all when all of them are found.
 * Off when GOATCOUNTER_CODE is empty, on localhost, in the reel export, and for a browser that opened the site once
 * with ?notrack (stored as GoatCounter's own `skipgc` flag; ?track turns it back on), so your own visits don't count.
 */

type Count = { path: string; title?: string; event?: boolean };
declare global {
    interface Window {
        goatcounter?: { count?: (vars: Count) => void; no_onload?: boolean };
    }
}

const queue: Count[] = [];
const seen = new Set<string>();
let enabled = false;

function send(vars: Count) {
    if (!enabled) return;
    const count = window.goatcounter?.count;
    if (count) count(vars);
    else queue.push(vars);
}

/** Counts a view of the given hash ("overview", "About.kt", or none for the IDE's start), once per visit */
export function trackView(hash: string) {
    const name = decodeURIComponent(hash.replace(/^#/, ""));
    const path = name.toLowerCase() === "overview" ? "/profile" : name ? `/ide/${name}` : "/ide";
    if (seen.has(path)) return;
    seen.add(path);
    send({ path, title: path === "/profile" ? "Profile" : name || "IDE" });
}

export function initAnalytics() {
    const params = new URLSearchParams(window.location.search);
    try {
        if (params.has("notrack")) localStorage.setItem("skipgc", "t");
        if (params.has("track")) localStorage.removeItem("skipgc");
        if (localStorage.getItem("skipgc") === "t") return;
    } catch {
        /* storage blocked: count as usual */
    }
    if (!GOATCOUNTER_CODE || params.has("reel-export") || /^(localhost|127\.|\[::1\])/.test(window.location.hostname)) return;
    enabled = true;

    // Counting is done by hand (no_onload), so the first view carries the real route and the referrer
    window.goatcounter = { no_onload: true };
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    script.onload = () => {
        while (queue.length) window.goatcounter?.count?.(queue.shift()!);
    };
    document.head.appendChild(script);

    trackView(window.location.hash);
    window.addEventListener(ACHIEVEMENT_EVENT, (e) => {
        const { id, count } = (e as CustomEvent<AchievementUnlock>).detail;
        send({ path: `achievement/${id}`, title: `Achievement: ${ACHIEVEMENT_BY_ID[id]?.title ?? id}`, event: true });
        if (count === ACHIEVEMENT_TOTAL) send({ path: "achievement/all", title: "Found all achievements", event: true });
    });
}

/**
 * The site's total visitor count from GoatCounter's public counter ("12,345"), or null while loading, when analytics
 * is off, or when the dashboard's "Allow adding visitor counts on your website" setting is off (it answers 403 then).
 * Fetched once per page load.
 */
let totalPromise: Promise<string | null> | null = null;
export function fetchVisitorTotal(): Promise<string | null> {
    if (!GOATCOUNTER_CODE) return Promise.resolve(null);
    totalPromise ??= fetch(`https://${GOATCOUNTER_CODE}.goatcounter.com/counter/TOTAL.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { count?: string } | null) => (d?.count && d.count !== "0" ? d.count : null))
        .catch(() => null);
    return totalPromise;
}

export type VisitorCountry = { code: string; name: string; count: number };

/**
 * Visits per country, most first, from visitors.json (written at deploy time by scripts/visitor-stats.mjs, since
 * GoatCounter's per-country stats need a private token); an empty list when it doesn't exist (local builds, no token).
 */
let countriesPromise: Promise<VisitorCountry[]> | null = null;
export function fetchVisitorCountries(): Promise<VisitorCountry[]> {
    countriesPromise ??= fetch(asset("visitors.json"))
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { countries?: VisitorCountry[] } | null) => (Array.isArray(d?.countries) ? d.countries : []))
        .catch(() => []);
    return countriesPromise;
}

/** "TN" → 🇹🇳 (regional indicator letters) */
export const flagOf = (code: string) => String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
