import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { buildDate } from './scripts/git-log.mjs'
import { seo } from './scripts/seo.mjs'
import { hasReelMp4, homepage } from './scripts/site-env.mjs'

// https://vite.dev/config/
export default defineConfig({
    plugins: [tailwindcss(), react(), seo()],
    base: './',
    define: {
        // The latest commit's date, for the phone's Build number (no messages or hashes: they'd lead to the repo)
        __BUILD_DATE__: JSON.stringify(buildDate()),
        // The canonical URL, shown in the intro reel
        __HOMEPAGE__: JSON.stringify(homepage()),
        // The intro reel offers its MP4 (npm run reel) for download once it exists
        __REEL_MP4__: JSON.stringify(hasReelMp4()),
    },
})
