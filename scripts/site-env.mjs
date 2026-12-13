// Build-time facts for vite.config.ts (kept in plain JS: the config's tsconfig has no Node types).
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);

/** The site's canonical URL, from package.json */
export const homepage = () => JSON.parse(readFileSync(new URL("package.json", root), "utf8")).homepage;

/** Whether public/intro.mp4 (made by `npm run reel`) exists */
export const hasReelMp4 = () => existsSync(new URL("public/intro.mp4", root));
