import { useEffect } from "react";
import { unlock } from "./achievements.ts";

// "The tab misses you": while the page is hidden, the tab's title cycles through a few lines and the favicon becomes
// a sleeping cat (the Profile pointer's ginger cat, eyes shut, with a "z"). Both are put back when the page shows
// again, keeping whatever title the app had set.

const LINES = ["Come back, the build is lonely 🥺", "Your code misses you", "The cat is waiting 🐱", "Psst… your app is still running"];
const CYCLE_MS = 3000;

const INK = "#3B2410";
/** An original sleeping ginger cat head, drawn for the favicon (64×64) */
const SLEEPING_CAT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC56B"/><stop offset="1" stop-color="#EE8A2E"/></linearGradient></defs>
<g transform="translate(29 38) rotate(-8)" stroke-linejoin="round">
<path d="M-19 -6 L-12 -29 L-3 -17 Z" fill="url(#f)" stroke="${INK}" stroke-width="2.6"/>
<path d="M-15 -9 L-11.5 -22 L-6 -15 Z" fill="#F7A1B0"/>
<path d="M19 -6 L12 -29 L3 -17 Z" fill="url(#f)" stroke="${INK}" stroke-width="2.6"/>
<path d="M15 -9 L11.5 -22 L6 -15 Z" fill="#F7A1B0"/>
<ellipse cx="0" cy="0" rx="21" ry="18" fill="url(#f)" stroke="${INK}" stroke-width="2.6"/>
<path d="M-4 -17 L-3.2 -12 M0 -17.6 L0 -11.6 M4 -17 L3.2 -12" stroke="#C96A1C" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="0" cy="8" rx="8.5" ry="6" fill="#FFE9C7"/>
<ellipse cx="-12.5" cy="6" rx="3.2" ry="2" fill="#F7A1B0"/>
<ellipse cx="12.5" cy="6" rx="3.2" ry="2" fill="#F7A1B0"/>
<path d="M-11 -1 Q-7.5 2.6 -4 -1 M4 -1 Q7.5 2.6 11 -1" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M-2 4.4 L2 4.4 L0 6.6 Z" fill="#E5607A" stroke="${INK}" stroke-width="1.1"/>
<path d="M-3 8.6 Q0 10.4 3 8.6" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
</g>
<g fill="#F4CE14" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">
<path d="M44 4 H55 L46 13 H56 V16 H42 L51 7 H44 Z"/>
<path d="M52 19 H59 L54 24 H60 V26 H51 L56 21 H52 Z"/>
</g>
</svg>`;
const SLEEPING_ICON = `data:image/svg+xml,${encodeURIComponent(SLEEPING_CAT)}`;

export function useTabMissesYou() {
    useEffect(() => {
        let saved: { title: string; icons: { el: HTMLLinkElement; href: string; type: string }[] } | null = null;
        let timer = 0;
        let at = Math.floor(Math.random() * LINES.length);

        const hide = () => {
            if (saved) return;
            const icons = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')].map((el) => ({ el, href: el.href, type: el.type }));
            saved = { title: document.title, icons };
            if (!icons.length) {
                // No favicon tag (shouldn't happen): add one for the nap, removed when the page shows again
                const el = document.createElement("link");
                el.rel = "icon";
                el.dataset.nap = "";
                document.head.appendChild(el);
                icons.push({ el, href: "", type: "" });
            }
            for (const { el } of icons) {
                el.type = "image/svg+xml";
                el.href = SLEEPING_ICON;
            }
            const next = () => {
                document.title = LINES[at % LINES.length];
                at++;
            };
            next();
            timer = window.setInterval(next, CYCLE_MS);
        };
        const show = () => {
            if (!saved) return;
            unlock("came-back");
            window.clearInterval(timer);
            document.title = saved.title;
            for (const { el, href, type } of saved.icons) {
                if (el.dataset.nap !== undefined) el.remove();
                else {
                    el.type = type;
                    el.href = href;
                }
            }
            saved = null;
        };
        const onChange = () => (document.hidden ? hide() : show());
        document.addEventListener("visibilitychange", onChange);
        return () => {
            document.removeEventListener("visibilitychange", onChange);
            show();
        };
    }, []);
}
