/// <reference types="vite/client" />

/** The latest commit's date (YYYY-MM-DD), injected at build time by vite.config.ts; null without git */
declare const __BUILD_DATE__: string | null;

/** The site's canonical URL (package.json `homepage`), injected by vite.config.ts */
declare const __HOMEPAGE__: string;

/** Whether public/intro.mp4 (made by `npm run reel`) exists, injected by vite.config.ts */
declare const __REEL_MP4__: boolean;
