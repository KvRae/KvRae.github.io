/// <reference types="vite/client" />

/** Recent commits, injected at build time by vite.config.ts */
declare const __GIT_LOG__: { hash: string; subject: string; date: string; refs: string[] }[];

/** The site's canonical URL (package.json `homepage`), injected by vite.config.ts */
declare const __HOMEPAGE__: string;

/** Whether public/intro.mp4 (made by `npm run reel`) exists, injected by vite.config.ts */
declare const __REEL_MP4__: boolean;
