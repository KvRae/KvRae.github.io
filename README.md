# KvRae — Android Engineer Portfolio

[![Portfolio preview](public/og.png)](https://kvrae.tech)

**Live:** [kvrae.tech](https://kvrae.tech)

The portfolio of Karam Mannai (KvRae), an Android engineer. You can view it two ways:

- **Developer mode**: an IDE in the browser. It has a project tree, editor tabs, Kotlin generated from my profile, and an emulator showing a Material 3 Expressive phone app. Press Run to try my apps, live, on that emulator.
- **Simple mode**: a one-page Material 3 profile for recruiters. It covers experience, apps, skills, reviews and contact.

Both modes are built from the same data in `src/data/*.json`.

---

## Features

- **Apps you can run**: web rebuilds of my apps. You can pick any of them from the run menu.
  - **BeadsLeads**: a board game against a CPU that plays a solved position table.
  - **Easy Kitchen**: a recipe app.
  - **Slikoo**: an app for booking meals hosted by locals.
  - **MINE**: indoor navigation with a 3D floor plan and A* routing.
  - **Ainan Salsabila**: a content-protection app, in Arabic (right to left) or English.
- **Emulator**: phone, foldable (you can fold it) and tablet frames. It has light and dark themes and a navigation bar or rail.
- **IDE tools**:
  - Logcat replays my career as a log.
  - Gradle-style build output, plus a debugger with breakpoints.
  - A terminal with commands such as `help`, `whoami`, `projects`, `run <app>` and `contact`.
  - A profiler for the tools I use, the site's real Git history, and Search Everywhere.
- **Intro**: a splash screen, a replayable intro, and an intro reel (`public/intro.mp4`).
- **Contact and feedback forms**, sent through EmailJS.
- **Résumé**: an ATS-friendly PDF (`public/resume.pdf`) built from the same data.
- **SEO**: for crawlers and link previews that don't run JavaScript, the page includes a static HTML résumé, Open Graph tags and JSON-LD. For AI assistants it serves `llms.txt`, `llms-full.txt` and `resume.json`.

## Tech stack

React 19, TypeScript, Vite 7, Tailwind CSS v4, react-icons and EmailJS. Headless Chrome renders the résumé, the share image and the intro reel.

## Getting started

```bash
git clone https://github.com/KvRae/KvRae.github.io.git
cd KvRae.github.io
git checkout android-site
npm install
npm run dev
```

| Command           | What it does                                              |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Start the dev server                                      |
| `npm run build`   | Type-check and build to `dist/`                           |
| `npm run preview` | Serve the build                                           |
| `npm run lint`    | Run ESLint                                                |
| `npm run resume`  | Regenerate `public/resume.pdf` from `src/data`            |
| `npm run og`      | Regenerate `public/og.png`, the link-preview image        |
| `npm run reel`    | Record the intro reel to `public/intro.mp4`               |

The last three need Chrome or Chromium. Set `CHROME_PATH` if it isn't found.

## Editing the content

All the content lives in `src/data/`: `about`, `experience`, `projects`, `profile`, `tools` and `testimonials`. The IDE files, phone screens, profile page, search, Logcat, résumé and SEO files are all generated from it. After changing the data, run `npm run resume` again (and `npm run og` or `npm run reel` if they are affected), because those files are committed.

## Branches

- `android-site`: this site, the IDE-style portfolio.
- `android-site-clean`: a simpler Material-style version.
- `react-v2`: the earlier retro "OS desktop" portfolio.

## Deployment

Every push to `android-site` is deployed to GitHub Pages with GitHub Actions (`.github/workflows/deploy.yml`), on the custom domain kvrae.tech.

## Credits

The Android robot is reproduced or modified from work created and shared by Google and used according to terms described in the Creative Commons 3.0 Attribution License. Kotlin and Java are trademarks of their respective owners. Recipe data and pictures in the Easy Kitchen demo come from TheMealDB.
