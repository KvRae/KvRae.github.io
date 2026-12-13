import { about, resumeUrl } from "./content.ts";
import { installConsoleAchievements } from "./achievements.ts";

// An original ginger cat head (the Profile view's pointer, in ASCII), with a speech line beside it
const CAT = [
    "   |\\        /|",
    "   | \\______/ |     Inspecting my code?",
    "   |  o    o  |     You're my kind of person.",
    "  =\\    ^^    /=",
    "    \\__ \\/ __/",
    "       \"\"\"\"",
].join("\n");

const MONO = "font-family: 'Fira Code', ui-monospace, monospace;";

/** A hello for anyone who opens the browser's DevTools: the cat, where to find the résumé and code, and two hints. */
export function consoleGreeting() {
    if (typeof console === "undefined") return;
    installConsoleAchievements();
    const resume = new URL(resumeUrl, window.location.href).href;
    console.log(`%c${CAT}`, `${MONO} color: #F2963A; font-size: 12px; line-height: 1.35; font-weight: 700;`);
    console.log(
        "%cInspecting my code? You're my kind of person.",
        "font-size: 15px; font-weight: 800; color: #F4CE14; background: #231c00; padding: 4px 10px; border-radius: 999px;"
    );
    console.log(
        `%cRésumé (PDF): %c${resume}\n%cGitHub: %c${about.socials.github}`,
        "color: #8c8f94;",
        "color: #56a8f5;",
        "color: #8c8f94;",
        "color: #56a8f5;"
    );
    console.log(
        "%cPsst: open the Terminal and try being root.%c\nAnd if you remember your cheat codes: %c↑↑↓↓←→←→BA",
        `${MONO} color: #6aab73;`,
        "color: #bcbec4;",
        `${MONO} color: #F4CE14; font-weight: 700;`
    );
    console.log(
        "%cHunting easter eggs? Type %cachievements()%c to see which ones you've found.",
        "color: #bcbec4;",
        `${MONO} color: #F4CE14; font-weight: 700;`,
        "color: #bcbec4;"
    );
}
