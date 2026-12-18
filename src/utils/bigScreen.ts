/* "Better on a computer" (components/BigScreenNotice.tsx): who sees it, and remembering that they did */

const SEEN_KEY = "kvrae-bigscreen-seen"; // session: already shown
const DISMISSED_KEY = "kvrae-bigscreen-dismissed"; // forever: "don't show this again"

/**
 * A phone or tablet, told by its input rather than its width: touch is the only pointer (no mouse or trackpad), so a
 * narrow window on a laptop or desktop never counts. `?bigscreen` previews the notice anywhere.
 */
const touchDevice = () => window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;

export function shouldShowBigScreenNotice() {
    try {
        if (new URLSearchParams(location.search).has("bigscreen")) return true;
        if (new URLSearchParams(location.search).has("reel-export")) return false;
        return touchDevice() && !sessionStorage.getItem(SEEN_KEY) && !localStorage.getItem(DISMISSED_KEY);
    } catch {
        return false;
    }
}

export function markBigScreenSeen(forever: boolean) {
    try {
        sessionStorage.setItem(SEEN_KEY, "1");
        if (forever) localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
        /* private mode */
    }
}
