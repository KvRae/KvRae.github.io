// Builds public/resume.pdf from src/data/*.json (the same data the site uses).
// Renders an HTML résumé and prints it with headless Chrome: `npm run resume`.
// Set CHROME_PATH if Chrome/Chromium isn't found automatically.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => JSON.parse(readFileSync(join(root, "src/data", name), "utf8"));

const about = read("about.json");
const profile = read("profile.json");
const experience = read("experience.json");
const projects = read("projects.json");
const { homepage } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const link = (url, text = bare(url)) => `<a href="${esc(url)}">${esc(text)}</a>`;

const name = about.fullName.trim();
const current = experience.find((e) => /present/i.test(e.period));
const title = current?.role ?? about.role;
const isAndroid = (p) => p.platform !== "web" && p.stack.includes("Android");
const storeName = (url) => (url.includes("play.google.com") ? "Google Play" : "AppGallery");

const contact = [
    esc(about.location),
    link(`mailto:${about.contactEmail}`, about.contactEmail),
    link(about.socials.linkedin),
    link(about.socials.github),
    homepage && link(homepage, `${bare(homepage)} (portfolio)`),
].filter(Boolean);

const jobs = experience
    .map(
        (job) => `
        <article class="job">
            <header>
                <h3>${esc(job.role)} <span class="at">· ${esc(job.company)}</span></h3>
                <span class="period">${esc(job.period)}${job.location ? ` · ${esc(job.location)}` : ""}</span>
            </header>
            ${job.summary ? `<p class="lead">${esc(job.summary)}</p>` : ""}
            <ul>${job.description.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
            ${job.stack ? `<p class="stack">${job.stack.map(esc).join(" · ")}</p>` : ""}
        </article>`
    )
    .join("");

const projectLinks = (p) =>
    [p.playstore && link(p.playstore, storeName(p.playstore)), p.link && link(p.link, "Website"), p.github && link(p.github, "Code")]
        .filter(Boolean)
        .join(" · ");

const apps = projects
    .filter(isAndroid)
    .map(
        (p) => `
        <article class="project">
            <header><h3>${esc(p.name)}</h3><span class="links">${projectLinks(p)}</span></header>
            <p>${esc(p.description)} <span class="stack">${p.stack.map(esc).join(", ")}</span></p>
        </article>`
    )
    .join("");

const others = projects
    .filter((p) => !isAndroid(p))
    .map((p) => `<li><strong>${esc(p.name)}</strong>: ${esc(p.description)} <span class="stack">${p.stack.map(esc).join(", ")}</span>${projectLinks(p) ? ` · ${projectLinks(p)}` : ""}</li>`)
    .join("");

const skills = profile.skills
    .map((g) => `<div class="skill"><span class="group">${esc(g.group)}</span><span>${g.items.map(esc).join(" · ")}</span></div>`)
    .join("");

const edu = profile.education;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(name)} · Résumé</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wght@8..144,300..800&display=swap" rel="stylesheet">
<style>
    @page { size: A4; margin: 11mm 13mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Roboto Flex", Roboto, "Helvetica Neue", Arial, sans-serif; font-size: 9pt; line-height: 1.33; color: #1e1b13; }
    a { color: inherit; text-decoration: none; }
    .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 10px; border-bottom: 3px solid #f4ce14; }
    h1 { font-size: 25pt; font-weight: 600; letter-spacing: -0.02em; line-height: 1.1; }
    .title { font-size: 12pt; color: #6d5e00; font-weight: 500; margin-top: 2px; }
    .contact { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: 8.6pt; color: #4b4739; }
    .mark { width: 46px; height: 46px; flex-shrink: 0; }
    section { margin-top: 10px; }
    h2 { font-size: 9pt; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #6d5e00; margin-bottom: 6px; display: flex; align-items: center; gap: 8px; }
    h2::after { content: ""; flex: 1; height: 1px; background: #e2dccb; }
    .summary { font-size: 10pt; color: #2f2b20; }
    .highlights { margin: 4px 0 4px 14px; columns: 2; column-gap: 18px; font-size: 9pt; }
    .highlights li { break-inside: avoid; margin-bottom: 1px; }
    .job .lead { font-style: italic; color: #4a4536; margin: 1px 0 2px; }
    .job .stack { font-size: 8.4pt; color: #6d5e00; margin-top: 2px; }
    .extras { margin-top: 5px; font-size: 9pt; }
    .extras p { margin-top: 1px; }
    .job, .project { break-inside: avoid; margin-bottom: 6px; }
    .job header, .project header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    h3 { font-size: 10.2pt; font-weight: 600; }
    .at { font-weight: 400; color: #4b4739; }
    .period { font-size: 8.6pt; color: #6b6555; white-space: nowrap; font-variant-numeric: tabular-nums; }
    ul { margin-top: 3px; padding-left: 13px; }
    li { margin-top: 1.5px; }
    li::marker { color: #c9a400; }
    .links { font-size: 8.4pt; color: #6d5e00; white-space: nowrap; }
    .project p { color: #2f2b20; }
    .stack { color: #6b6555; font-size: 8.6pt; }
    .others li { margin-top: 2px; }
    .skill { display: grid; grid-template-columns: 185px 1fr; gap: 10px; padding: 2px 0; }
    .group { font-weight: 600; }
    .edu { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; break-inside: avoid; }
    .note { display: inline-block; margin-left: 4px; padding: 1px 8px; border-radius: 99px; background: #fbefb0; color: #554500; font-size: 8.4pt; font-weight: 600; }
</style>
</head>
<body>
    <header class="top">
        <div>
            <h1>${esc(name)}</h1>
            <p class="title">${esc(title)}</p>
            <p class="contact">${contact.map((c) => `<span>${c}</span>`).join("")}</p>
        </div>
        <svg class="mark" viewBox="0 0 127 131" aria-hidden="true">
            <rect x="3.5" y="3.5" width="119.896" height="123.48" rx="10.5" fill="#090905" stroke="#F4CE14" stroke-width="7"/>
            <path d="${readFileSync(join(root, "src/components/logoPath.ts"), "utf8").match(/"(M[^"]+)"/)[1]}" fill="#F4CE14"/>
        </svg>
    </header>

    <section>
        <h2>Profile</h2>
        <p class="summary">${esc(profile.summary)}</p>
        <ul class="highlights">${profile.highlights.map((h) => { const [label, rest] = h.split(/:\s(.+)/); return `<li>${rest ? `<strong>${esc(label)}:</strong> ${esc(rest)}` : esc(h)}</li>`; }).join("")}</ul>
        <p class="summary">${esc(profile.openTo)}</p>
    </section>

    <section><h2>Experience</h2>${jobs}</section>

    <section><h2>Android apps</h2>${apps}${others ? `<p style="margin-top:6px;font-weight:600">Other projects</p><ul class="others">${others}</ul>` : ""}</section>

    <section><h2>Skills</h2>${skills}</section>

    <section>
        <h2>Education</h2>
        <div class="edu">
            <div>
                <h3>${esc(edu.degree)}</h3>
                <p>${esc(edu.school)} · ${esc(edu.location)}${edu.note ? ` <span class="note">${esc(edu.note)}</span>` : ""}</p>
            </div>
            <span class="period">${esc(edu.period)}</span>
        </div>
        <div class="extras">
            <p><strong>Certification:</strong> ${profile.certifications.map(esc).join(", ")} &nbsp;·&nbsp; <strong>Awards:</strong> ${profile.awards.map(esc).join(", ")}</p>
            <p><strong>Languages:</strong> ${profile.languages.map((l) => `${esc(l.language)} (${esc(l.level.toLowerCase())})`).join(", ")}</p>
        </div>
    </section>
</body>
</html>`;

const chrome = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((p) => p && existsSync(p));
if (!chrome) {
    console.error("Chrome/Chromium not found. Set CHROME_PATH to its executable.");
    process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "resume-"));
const htmlPath = join(work, "resume.html");
const out = join(root, "public", "resume.pdf");
writeFileSync(htmlPath, html);
try {
    execFileSync(
        chrome,
        [
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--virtual-time-budget=8000", // let the web font load
            `--user-data-dir=${join(work, "profile")}`,
            `--print-to-pdf=${out}`,
            pathToFileURL(htmlPath).href,
        ],
        { stdio: ["ignore", "ignore", "pipe"] }
    );
    console.log(`Wrote ${out}`);
} finally {
    rmSync(work, { recursive: true, force: true });
}
