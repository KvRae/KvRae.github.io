# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This is the `android-site` branch: a portfolio presenting Karam Mannai as an Android engineer, styled as an IDE (project tree, editor tabs, syntax-highlighted Kotlin, Compose-style phone previews, Logcat, Gradle build output). It reuses the content of the retro "OS desktop" portfolio, which lives on `react-v2` and is the live site at kvrae.github.io. A simpler Material-style version is kept on `android-site-clean`. These branches are separate sites; don't merge between them without being asked.

React 19 + TypeScript + Vite 7 + Tailwind CSS v4 (via `@tailwindcss/vite`, no tailwind config file) + react-icons + `@emailjs/browser`.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (type-check, project references) then vite build → dist/
npm run lint      # ESLint (flat config, eslint.config.js)
npm run preview   # serve the built dist/
npm run resume    # regenerate public/resume.pdf from src/data (needs Chrome/Chromium; CHROME_PATH to override)
```

There is no test suite.

## Deployment

- `.github/workflows/deploy.yml` on this branch deploys to GitHub Pages (kvrae.github.io) on every push to **`android-site`**, so pushing this branch publishes the live site. `react-v2` still has its own copy of the workflow triggering on `react-v2`, and whichever branch was pushed last wins.
- `vite.config.ts` sets `base: './'`. Resolve public files with `asset()` from `utils/content.ts`, not hardcoded `/img/...` URLs, so paths work under any deploy path.

## Architecture

**Everything is generated from `src/data/*.json`.** The data was last updated from the LinkedIn profile export (Dec 2026). Projects can carry an `icon` (launcher image under `public/`), which `AppIcon` shows instead of the letter tile, and the generated code adds an `icon` argument. Jobs can carry optional `location`, `summary` and `stack`, and `profile.json` has `headline`, `highlights`, `openTo`, `certifications`, `awards` and `languages`. All of these are shown in the Overview, the phone, the generated Kotlin and the résumé. Edit the JSON, never the generated code. That includes the résumé: `scripts/build-resume.mjs` renders the data to HTML and prints `public/resume.pdf` (2 A4 pages) with headless Chrome. The PDF is committed, so rerun `npm run resume` after changing the data. Every Résumé button uses `resumeUrl`/`resumeFileName` from `utils/content.ts` (a download, not a link). `utils/content.ts` and `utils/projects.ts` type the data and compute derived values (years of experience, current role, company count, store-app count).

**The IDE is a file registry** (`ide/files.tsx`, `FILES`). Each entry has a tree location (`dir`, in the IDE's "Android" project-view style), a `lang`, `code` and `renderPreview`. The project tree (`buildTree`), editor tabs, status bar and README quick-open all derive from it. To add a section, add a code generator and a preview, then add one `FILES` entry. Project files are created automatically from `projects.json`, one `<PascalName>.kt` per project, in `.apps` or `.other` depending on `isAndroidProject`.

- **Code** (`ide/code.ts`) is built as lines of typed tokens (`ide/tokens.ts`), not parsed. There is no highlighter to maintain: use the `t.*` helpers and `indent()`. The editor soft-wraps with a hanging indent taken from each line's leading spaces.
- **Previews** are one Material 3 phone app (`ide/phone/`). Only README renders as a document (`previewIsDocument`, `ReadmePreview.tsx`).
  - `PhoneShell` stays mounted while files change. It holds the frame (`components/PhoneMockup`), the bottom navigation bar, the light/dark theme (`localStorage` key `kvrae-phone-theme`), touch ripples, screen transitions, and the launch screen played after Run (`launchKey`). The device menu (`ui/DeviceMenu.tsx`, in the toolbar and Logcat) switches the frame between the profiles in `ide/devices.ts` (`localStorage` key `kvrae-device`). The frame animates to the new size, and foldable/tablet swap the navigation bar for an M3 navigation rail. A mouse can drag to scroll like a finger (`utils/dragScroll.ts`): it picks the axis, flings with momentum, and never turns a drag into a click.
  - Each screen in `screens.tsx` is the `renderPreview` of one file. A file's `phoneTab` picks the highlighted nav tab. `phoneDetail` marks a pushed screen (back arrow, no nav bar), as used for project files and Education.
  - Build screens from the M3 components in `m3.tsx` (Screen scaffold with collapsing top app bar and extended FAB, Button, chips, ListItem, Card, OutlinedTextField, Snackbar, NavigationBar), the `m3-*` type scale classes and the M3 color roles. Don't use raw colors.
  - The phone screen is a `@container/phone`. The `compact:` variant (defined in `index.css`) applies on screens narrower than 240px (Small Phone): the nav bar tightens, the Home buttons stack, and the FAB shows only its icon. Use it rather than viewport breakpoints for anything inside the phone.
  - The light and dark schemes are CSS-variable scopes (`.m3-dark`, `.m3-light` in `index.css`), so the normal token classes re-theme inside the phone.
  - The contact form (`useContactForm`) uses EmailJS with the retro site's template; the IDs are in `utils/consts.ts`.
- **Run configurations** (`ide/apps.ts`, `APPS`): the menu next to Run (`ui/RunConfigMenu.tsx`, `localStorage` key `kvrae-run-app`) picks which app the emulator runs: `app` (the portfolio) or `easy-kitchen`. Picking one builds it (`buildOutput` names its module and package) and launches it. `App.tsx` keeps the selected config (`app`) apart from what the emulator shows (`runningApp`). While another app runs, every phone preview shows it (README still renders as a document) and the preview header offers "Run portfolio app". The portfolio's project screen shows "Run it on this phone" for apps with a web build (`usePhone().runApp`), and the terminal has `run <app>`.
  - **Easy Kitchen** (`ide/apps/easykitchen/`) is a web mock of the Compose app in `~/StudioProjects/Easy-Kitchen-Compose` (github.com/KvRae/Easy-Kitchen). It has the same screens, texts (typos included: "Chief", "Userame"), colours and flows: splash, onboarding, login/register/forgot password, Home/Meals/Pantry Match/AI Chef tabs with the drawer, search, meal detail, filtered meals, basket and saved meals. Settings is unreachable in the app, so it is left out.
  - Colours are `.ek-light`/`.ek-dark` in `index.css` (from the app's `Color.kt`), on the same role names, so `bg-primary` etc. re-theme. The font is Poppins (`fontClass` on `PhoneMockup`). Icons in `icons.tsx` are converted from the app's vector drawables; the Google logo is left out, per the styling rules.
  - It is adaptive, using M3 window size classes as container-query variants on the emulator screen (`medium:` ≥380px = foldable, `expanded:` ≥540px = tablet, defined in `index.css`):
    - Foldable and tablet (`device.rail`, `useEk().wide`) swap the bottom bar for a navigation rail, with the drawer button on top.
    - Meal lists use `CARD_GRID`: 1, 2 or 3 columns.
    - Meal detail becomes two panes split at the hinge.
    - On tablets, Pantry Match keeps the basket open as a side pane.
    - Auth screens, chat, sheets and dialogs keep a readable width.
  - The light/dark theme follows the emulator theme (`kvrae-phone-theme`), light by default. Sizes are the Compose dp values × about 0.65. The app's state lives in a module variable, so it survives preview remounts. Each Run cold-starts it at the splash.
  - Data (`data.json`) is a sample from TheMealDB, the format the app's backend serves; images load from themealdb.com as in the app. Lottie animations are replaced by icon illustrations. The AI chef answers from canned replies, and the screen says so.
- **Logcat** (`ide/logcat.ts`, `careerLog`) turns experience, education and testimonial dates into a sorted, timestamped log that streams in. `buildOutput` is the fake Gradle output for Run and Make Project. Run then opens `About.kt`.
- **Two views** (`App.tsx` `view`, toggled in the toolbar): **Overview** (`overview/Overview.tsx`), a plain one-page résumé for non-technical recruiters, and the **IDE**. The Overview is a Material 3 page in the same `.m3-dark`/`.m3-light` schemes as the phone (its own theme toggle, `localStorage` key `kvrae-overview-theme`). It has a navigation rail with a FAB on desktop and a bottom navigation bar below 1024px, both driven by a scroll spy on `data-section`. It also uses expressive "cookie" shapes (`MorphPath` morphs between them with SMIL; every shape has 240 points so they interpolate), M3 motion (`ov-item`/`--i` staggers inside a revealed section, `ov-press` squish and shape morph on press, `ov-indicator` nav pills, `--sy` scroll parallax), a View Transitions circular theme reveal from the toggle, count-up stats, sections that rise in (`ov-*` classes), and ripples (`utils/ripple.ts`, shared with the phone). Overview "See it in the IDE" links switch views and open the matching file. Files also carry a plain-language `label` ("Work experience", "Contact", …), shown in the tree, tabs and breadcrumbs. Keep recruiter-facing text free of jargon. The contact form logic is shared through `utils/useContactForm.ts`.
- **Startup and navigation** (`App.tsx`):
  - `SplashScreen` plays once per browser session (`sessionStorage` key `kvrae-booted`). Its icon flips through K, Android, Kotlin and Java while the steps load, the title swaps with it (`FACE_TITLE`: KvRae, Android, Kotlin, Java, back to KvRae at Launch; letters blur out and rise in), the caption under it swaps too (`FACE_CAPTION`, in the logo's color), and the background washes into each logo's tint (`FACE_BG`) as a circle growing from the icon. Enter launches from anywhere once it's ready. Clicking or pressing a key jumps to the end.
  - Splash motion (`splash-*` in `index.css`): the pointer sets `--px`/`--py` on the root without re-rendering, which tilts the icon (with a glare) and shifts the dot grid and glow. Background particles are one canvas (`SplashParticles.tsx`) with a motion per logo (K sparks rise, Android orbits the icon, Kotlin streaks diagonally, Java steam curls up); at each change the old pattern fades out and a burst leaves the icon. The progress bar takes the logo's colour (gold on K and at Launch) and glows once per change, a shine sweeps the name, captions blur in and out and the Launch button leans toward the cursor.
  - Performance rules for the splash: animate only `transform`/`opacity` (the grid, the halo ring and the wave scroll on HTML wrappers); no animated `content`, `box-shadow`, SVG geometry or SVG-child transforms. While the splash covers the app, `html[data-covered]` pauses the app's animations and `MorphPath` pauses its SMIL morph; both resume when the launch reveal starts (`launchFromSplash`).
  - The splash ends with a "Launch IDE" button and a "quick overview" link. The choice sets the view underneath immediately, then a circular mask reveal opens from the button (`--reveal-r`, `@property`).
  - **Replay intro** (toolbar button, or the `intro` terminal command): `replayIntro(origin)` in `App.tsx` closes the page into a circle on the clicked control (`.intro-close`, the launch reveal run backwards, into `SPLASH_BG`). The splash then remounts (`introKey`) with the full Launch IDE / overview choices.
  - `WelcomeDialog` (Overview or IDE) only appears if the visitor hasn't chosen yet and the splash didn't run (`localStorage` keys `kvrae-welcomed` and `kvrae-view`).
  - `TipsDialog` shows only in the IDE, once per session, unless "don't show again" was ticked (`localStorage` key `kvrae-tips-dismissed`).
    - It is a spotlight tour: each tip names `data-tour` targets, and the first visible one is dimmed around, outlined and pointed at.
    - The highlighted control stays clickable and clicking it advances the tour; a clip-path blocker swallows clicks elsewhere.
    - When renaming or moving a targeted control, keep its `data-tour` attribute. Give a hint per target name.
  - The URL hash follows the view and the open file (`#overview`, `#Experience.kt`), so either can be shared and opened directly.
  - `SearchEverywhere` (IDE only: Shift twice, Ctrl/Cmd+K, or the toolbar button) searches `ide/search.ts` `SEARCH_INDEX`, which is built from the data. Every result opens a file.
- **Feedback** (`components/FeedbackDialog.tsx`, `utils/feedback.ts`): an M3 dialog with an emoji rating, topic chips, message, optional name/email and a "may show publicly" consent.
  - It opens from the toolbar, the Overview's reviews section, the phone's Reviews FAB, the `feedback` terminal command and the tips tour.
  - It sends by EmailJS with the retro site's testimonial template (`TESTM_TEMPLATE_ID`: name, message, image, date), with rating, topic and consent folded into the message.
  - Nothing is published automatically: add reviews to `testimonials.json` by hand.
- **Bottom panel tabs:** Logcat, Profiler (`ui/ProfilerPanel.tsx`: the tools I develop with, from `src/data/tools.json`, as profiler lanes per category with a scrolling activity chart; selecting a tool shows what it's for and where it was used, and company names open Experience; the panel grows taller while it's open), Terminal (`ui/Terminal.tsx`: a command switch with help, whoami, ls, open, skills, tools, contact, run, …; add new commands there and list them in `HELP`) and Build.
- **Layout** (`App.tsx`): toolbar, tree, editor (Code / Split / Design) and bottom panel (Logcat / Build). At widths of 1024px and up the tree and bottom panel are open; below that, the tree is a drawer, Split falls back to Design, and the bottom panel opens on demand. Shortcuts: Shift+F10 runs, Ctrl/Cmd+F9 builds.

## Styling

Two token sets in `src/index.css` (`@theme`):
- `ide-*` and `syn-*`: a generic dark IDE palette and syntax colors for the chrome and code.
- Material 3-style `surface*`, `on-surface*`, `outline*` and `primary` (the KvRae gold `#F4CE14`): for the phone preview UIs.

Fonts: `font-sans` is Plus Jakarta Sans (IDE chrome, splash, Overview), `font-mono` is Fira Code (code, Logcat, Terminal), and `font-phone` is Roboto Flex, used only inside the phone so it still looks like Android. The IDE chrome uses 12.5–15px text; don't drop below 11.5px.

Use the token classes, not raw colors. Shared preview pieces (Chip, PlatformBadge, StoreButton, AppIcon, Logo) are in `components/ui.tsx`. Keep the look generic: no Android Studio or JetBrains name or logo, and no "Android" wordmark or Google logos. The Android robot (`components/AndroidHead.tsx`, used in the splash and toolbar logo flips) is allowed under CC BY 3.0. Keep the attribution line at the bottom of `ReadmePreview` whenever the robot is used. The splash also shows the Kotlin mark and the Java cup (from react-icons) to name the stack, and the same footer carries their trademark notes.
