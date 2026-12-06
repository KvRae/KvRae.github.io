# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is the `android-site` branch: a recruiter-focused, single-page website presenting Karam Mannai as an Android engineer, with clean Material 3-inspired styling. It reuses the content of the retro "OS desktop" portfolio, which lives on the `react-v2` branch and is the live site at kvrae.github.io. The two branches are separate sites; don't merge one into the other without being asked.

React 19 + TypeScript + Vite 7 + Tailwind CSS v4 (via `@tailwindcss/vite`, no tailwind config file) + react-icons + `@emailjs/browser`.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (type-check, project references) then vite build → dist/
npm run lint      # ESLint (flat config, eslint.config.js)
npm run preview   # serve the built dist/
```

There is no test suite.

## Deployment

- `.github/workflows/deploy.yml` deploys to GitHub Pages only on pushes to **`react-v2`**. Pushing this branch does not deploy anything. Publishing this site would need its own target (another repo or Pages project) or a workflow change, so ask first.
- `vite.config.ts` sets `base: './'`. Resolve public files with `asset()` from `utils/content.ts`, not hardcoded `/img/...` URLs, so paths work under any deploy path.

## Architecture

`App.tsx` stacks `components/Navbar` and the page sections in `src/sections/` (Hero, FeaturedApps, OtherProjects, Experience, Skills, Testimonials, Contact, Footer). There is no router: navigation is in-page anchors (`#apps`, `#experience`, …). `Navbar` highlights the section in view with an IntersectionObserver, so a new nav entry needs a matching section `id`.

**All content is data-driven from `src/data/*.json`.** Edit the JSON, not the components:
- `projects.json`, typed in `utils/projects.ts` (`platform`, `stack`, optional `screenshots`, `link`, `github`, `playstore`). `isAndroidProject` decides what goes in Featured Apps and what goes in "Beyond Android". The `playstore` field can hold a Google Play or a Huawei AppGallery URL, and `storeLabel()` picks the button text from the URL.
- `experience.json`, `testimonials.json` and `about.json` are typed and re-exported in `utils/content.ts`. Derived values used in the hero (years of experience, current role, company count) are computed there from `experience.json`, so they update automatically.
- `profile.json`: tagline, summary, education, skill groups and the Medium link.

**Phone mockups:** `components/PhoneMockup` is a generic phone frame (Tunis clock status bar, punch-hole camera, gesture bar). The hero puts a home-screen-style app list in it, and Featured Apps shows the selected app there: its `screenshots` (with prev/next), or an app detail screen when it has none.

**Email:** the Contact form sends through EmailJS with the same template and params as the retro site. IDs are in `utils/consts.ts`. There is no backend.

## Styling

Material 3-style dark tonal theme defined as Tailwind v4 `@theme` tokens in `src/index.css` (`surface*`, `on-surface*`, `outline*`, `primary` = KvRae gold `#F4CE14`, `primary-container`, …). Use these token classes (`bg-surface-container`, `text-on-surface-variant`, `bg-primary`) instead of raw colors. Shared pieces (Chip, PlatformBadge, StoreButton, AppIcon, SectionHeading, Logo) live in `components/ui.tsx`. Fonts: Roboto Flex (sans) and JetBrains Mono (mono accents), loaded from Google Fonts.
