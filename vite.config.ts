import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { gitLog } from './scripts/git-log.mjs'
import { seo } from './scripts/seo.mjs'

// https://vite.dev/config/
export default defineConfig({
    plugins: [tailwindcss(), react(), seo()],
    base: './',
    define: {
        // Recent commits for the IDE's Git tool window
        __GIT_LOG__: JSON.stringify(gitLog()),
    },
})
