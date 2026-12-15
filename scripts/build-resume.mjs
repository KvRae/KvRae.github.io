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
const isAndroid = (p) => p.platform !== "web";
const storeName = (url) => (url.includes("play.google.com") ? "Google Play" : "AppGallery");

// ATS-friendly: one column, standard section names, real text separators (" | ", ", ") so nothing runs together
// when the PDF is read as plain text, no logo, no icons, black text in a common font.
const plain = (t = "") => String(t).replace(/\s*→\s*/g, " to ");
const SEP = `<span class="sep"> | </span>`;

const contact = [
    esc(about.location),
    link(`mailto:${about.contactEmail}`, about.contactEmail),
    link(about.socials.linkedin),
    link(about.socials.github),
    homepage && link(homepage),
].filter(Boolean);

const jobs = experience
    .map(
        (job) => `
        <article class="entry">
            <div class="row"><h3>${esc(job.role)}${SEP}${esc(job.company)}</h3><span class="date">${esc(job.period)}</span></div>
            ${job.location ? `<p class="meta">${esc(job.location)}</p>` : ""}
            ${job.summary ? `<p class="lead">${esc(plain(job.summary))}</p>` : ""}
            <ul>${job.description.map((d) => `<li>${esc(plain(d))}</li>`).join("")}</ul>
            ${job.stack ? `<p class="tech"><strong>Technologies:</strong> ${job.stack.map(esc).join(", ")}</p>` : ""}
        </article>`
    )
    .join("");

const projectLinks = (p) =>
    [p.playstore && link(p.playstore, storeName(p.playstore) + (p.storeNote ? ` (${p.storeNote})` : "")), p.link && link(p.link, "Website"), p.github && link(p.github, "Source code")]
        .filter(Boolean)
        .join(SEP);

const projectEntry = (p) => `
        <article class="entry">
            <div class="row"><h3>${esc(p.name)}${SEP}<span class="kind">${esc(p.description)}${SEP}${p.client ? `Client: ${esc(p.client)}` : "Personal project"}</span></h3>${projectLinks(p) ? `<span class="date">${projectLinks(p)}</span>` : ""}</div>
            ${p.summary ? `<p class="about">${esc(p.summary.split(/(?<=\.) /)[0])}</p>` : ""}
            <p class="tech"><strong>Technologies:</strong> ${p.stack.map(esc).join(", ")}</p>
        </article>`;

const apps = projects.filter(isAndroid).map(projectEntry).join("");
const others = projects.filter((p) => !isAndroid(p)).map(projectEntry).join("");

const skills = profile.skills.map((g) => `<p class="skill"><strong>${esc(g.group)}:</strong> ${g.items.map(esc).join(", ")}</p>`).join("");

const edu = profile.education;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(name)} - ${esc(title)} - Resume</title>
<meta name="author" content="${esc(name)}">
<link href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<style>
    @page { size: A4; margin: 10mm 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Lato, Calibri, Arial, Helvetica, sans-serif; font-size: 9.3pt; line-height: 1.21; color: #111; }
    a { color: inherit; text-decoration: none; }
    header { text-align: center; padding-bottom: 6px; }
    h1 { font-size: 21pt; font-weight: 700; letter-spacing: 0.01em; }
    .title { font-size: 11.5pt; margin-top: 1px; }
    .contact { margin-top: 4px; font-size: 9pt; color: #222; }
    .sep { color: #777; }
    section { margin-top: 7px; }
    h2 { font-size: 10.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #111; padding-bottom: 1px; margin-bottom: 5px; }
    h3 { font-size: 10pt; font-weight: 700; }
    .kind { font-weight: 400; }
    .row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .date { font-size: 9.2pt; white-space: nowrap; }
    .meta { font-size: 9pt; color: #333; }
    .lead { font-style: italic; color: #222; margin-top: 1px; }
    .entry { break-inside: avoid; margin-bottom: 5px; }
    /* Bullets as real text characters, so they survive in plain-text extraction */
    ul { margin-top: 1px; list-style: none; }
    li { margin-top: 1px; padding-left: 11px; text-indent: -8px; }
    li::before { content: "• "; }
    .tech { margin-top: 2px; font-size: 9.2pt; }
    .skill { margin-top: 2px; }
    .summary { margin-bottom: 2px; }
    .about { margin-top: 1px; }
</style>
</head>
<body>
    <header>
        <h1>${esc(name)}</h1>
        <p class="title">${esc(title)}</p>
        <p class="contact">${contact.join(SEP)}</p>
    </header>

    <section>
        <h2>Summary</h2>
        <p class="summary">${esc(plain(profile.summary))} ${esc(profile.openTo)}</p>
        <ul>${profile.highlights.map((h) => { const [label, rest] = h.split(/:\s(.+)/); return `<li>${rest ? `<strong>${esc(label)}:</strong> ${esc(plain(rest))}` : esc(plain(h))}</li>`; }).join("")}</ul>
    </section>

    <section><h2>Professional Experience</h2>${jobs}</section>

    <section><h2>Projects</h2>${apps}${others}</section>

    <section><h2>Skills</h2>${skills}</section>

    <section>
        <h2>Education</h2>
        <article class="entry">
            <div class="row"><h3>${esc(edu.degree)}</h3><span class="date">${esc(edu.period)}</span></div>
            <p>${esc(edu.school)}${SEP}${esc(edu.location)}${edu.note ? `${SEP}${esc(edu.note)}` : ""}</p>
        </article>
    </section>

    <section>
        <h2>Languages</h2>
        <p>${profile.languages.map((l) => `${esc(l.language)} (${esc(l.level)})`).join(", ")}</p>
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
