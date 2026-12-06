# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio styled as a retro pixel-art "operating system desktop" (boot screen → login → desktop with icons, draggable windows, dock, terminal). React 19 + TypeScript + Vite 7 + Tailwind CSS v4 (via `@tailwindcss/vite`, no tailwind config file) + Framer Motion + react-icons.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (type-check, project references) then vite build → dist/
npm run lint      # ESLint (flat config, eslint.config.js)
npm run preview   # serve the built dist/
```

There is no test suite.

## Deployment

- `.github/workflows/deploy.yml` builds and deploys `dist/` to GitHub Pages on every push to **`react-v2`** (not `main`). Pushing to `react-v2` publishes the live site.
- `vite.config.ts` sets `base: './'` so assets resolve with relative paths on Pages.

## Architecture

**Screen flow (state-driven, no router):**
`main.tsx` → `App.tsx` shows `pages/BootScreen` until `onFinish`, then `pages/SignInScreen`. `SignInScreen` owns auth state and renders `pages/DesktopScreen` once authenticated, either by password or via the "HR" button (`hrBypass`), which makes the desktop open `HRNoticeWindow` on mount. `SignInScreen` can also open `CrackTerminal`, a mini-game on the login screen. Logout is `window.location.reload()`.

**DesktopScreen is the window manager.** It is driven by an `APPS` array (id, labels, icon, component). Each app has a `closed | open | minimized` state, and the desktop icon grid, the open windows and the minimized-windows taskbar are all generated from that array. To add a window, create a component under `components/windows/desktop/` (or `games/`) that takes `onClose`, `onMinimize` and `isMinimized`, then add an entry to `APPS`. A minimized window stays mounted so its state survives: return `null` when `isMinimized`, or hide it with CSS if it contains an iframe, as `PacmanWindow` does. `DesktopScreen` also owns `DockBar` and the looping background audio (`assets/audio.mp3`).

`hooks/usePreventOverscroll` disables mobile overscroll and double-tap zoom (and can lock body scroll). Each top-level screen calls it.

**Content is data-driven from `src/data/*.json`.** Windows import JSON directly. Edit these files to change portfolio content, not the components:
- `about.json` → `AboutWindow`
- `projects.json` → `ProjectWindow`
- `experience.json` → `ExperienceWindow` (`logoUrl` points to `/img/...` in `public/img/`)
- `testimonials.json` → `TestimonialsWindow`
- `commands.json` → `TerminalWindow`: a map of command name to `{description, output}`. Some outputs are sentinel strings (`__CLEAR__`, `__EXIT__`, `__LOGOUT__`) that the terminal treats as actions. The `help` command's output is hand-written text, so update it when you add commands.

**Assets:** images and audio imported in code live in `src/assets/` (bundled by Vite). Images referenced by path from JSON live in `public/img/` (served as-is).

**Email:** `EmailWindow` (contact form) and `AddTestimonialFrom` (testimonial submission) send through `@emailjs/browser`. The service, template and public-key IDs are in `src/utils/consts.ts`. There is no backend.

## Styling

Tailwind utility classes inline, using a dark background (`#0b0b0d`) with a yellow/gold accent palette (`text-yellow-*`, gold drop-shadows). Global styles, the custom scrollbar and the pixel cursor are in `src/index.css` and `src/App.css`. Layouts are responsive (`sm:`/`md:` breakpoints), and the desktop has mobile touch handling (overscroll and double-tap zoom are disabled in `DesktopScreen`).
