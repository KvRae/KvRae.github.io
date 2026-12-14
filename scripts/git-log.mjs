import { execFileSync } from "node:child_process";

/**
 * The date (YYYY-MM-DD) of this site's latest commit, for the phone's "Build number" row; null if git isn't available.
 * Only the date: no commit messages or hashes reach the site, so it never points visitors at the repo (or its easter-egg spoilers).
 */
export function buildDate() {
    try {
        return execFileSync("git", ["log", "-1", "--pretty=format:%cs"], { encoding: "utf8" }).trim() || null;
    } catch {
        return null;
    }
}
