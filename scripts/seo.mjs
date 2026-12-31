// Build-time SEO for the single-page app, generated from src/data/*.json (the same data the site uses).
// - <head>: title, description, canonical, Open Graph / Twitter cards, JSON-LD (Person, WebSite, ProfilePage).
// - <div id="root">: a plain HTML résumé of the same content, so crawlers and link previews that don't run
//   JavaScript still read the page. React replaces it on mount (createRoot), so visitors see the app.
// - dist/robots.txt and dist/sitemap.xml.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => JSON.parse(readFileSync(join(root, "src/data", name), "utf8"));

const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function seo() {
    const about = read("about.json");
    const profile = read("profile.json");
    const experience = read("experience.json");
    const projects = read("projects.json");
    const { homepage } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

    const site = `${homepage.toLowerCase().replace(/\/$/, "")}/`;
    const abs = (path) => new URL(path.replace(/^\//, ""), site).href;
    const name = about.fullName.trim();
    const current = experience.find((e) => /present/i.test(e.period));
    const title = `${name} (${about.alias}) · Android Engineer · Kotlin & Jetpack Compose`;
    const description = `${name}, Android engineer in ${about.location}. ${profile.summary}`.slice(0, 300);
    const image = abs("og.png");
    const sameAs = [...Object.values(about.socials), profile.medium].filter(Boolean);
    const skills = [...new Set(profile.skills.flatMap((g) => g.items))];
    const storePage = (p) => `Store page${p.storeNote ? ` (${p.storeNote})` : ""}`;
    const owner = (p) => (p.client ? `Built for ${p.client}` : "Personal project");

    const person = {
        "@type": "Person",
        "@id": `${site}#person`,
        name,
        alternateName: about.alias,
        url: site,
        image: abs(about.photo),
        jobTitle: current?.role ?? about.role,
        description: profile.summary,
        ...(current && { worksFor: { "@type": "Organization", name: current.company } }),
        address: { "@type": "PostalAddress", addressLocality: about.location.split(",")[0].trim(), addressCountry: "TN" },
        alumniOf: { "@type": "CollegeOrUniversity", name: profile.education.school },
        knowsAbout: skills,
        knowsLanguage: profile.languages.map((l) => l.language),
        sameAs,
    };
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            person,
            { "@type": "WebSite", "@id": `${site}#website`, url: site, name: `${name} · ${about.alias}`, inLanguage: "en" },
            {
                "@type": "ProfilePage",
                "@id": `${site}#profile`,
                url: site,
                name: title,
                description,
                mainEntity: { "@id": `${site}#person` },
                isPartOf: { "@id": `${site}#website` },
                dateModified: new Date().toISOString(),
            },
        ],
    };

    const head = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="author" content="${esc(name)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${site}" />
    <link rel="alternate" type="text/markdown" title="Profile for AI assistants" href="${site}llms-full.txt" />
    <link rel="alternate" type="application/json" title="JSON Resume" href="${site}resume.json" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${esc(`${name} · ${about.alias}`)}" />
    <meta property="og:url" content="${site}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(profile.summary)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(`${name}, Android engineer`)}" />
    <meta property="profile:first_name" content="${esc(name.split(" ")[0])}" />
    <meta property="profile:last_name" content="${esc(name.split(" ").slice(1).join(" "))}" />
    <meta property="profile:username" content="${esc(about.alias)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@${esc(about.socials.twitter.split("/").pop())}" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(profile.summary)}" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`;

    const link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;
    const body = `
      <main class="seo-static">
        <header>
          <h1>${esc(name)} (${esc(about.alias)})</h1>
          <p><strong>${esc(profile.headline)}</strong></p>
          <p>${esc(about.location)} · ${link(`mailto:${about.contactEmail}`, about.contactEmail)} · ${link(abs(about.resume), "Résumé (PDF)")}</p>
          <p>${esc(profile.summary)}</p>
          <p>${esc(profile.openTo)}</p>
        </header>
        <section>
          <h2>Professional experience</h2>
          ${experience
              .map(
                  (job) => `<article>
            <h3>${esc(job.role)}, ${esc(job.company)}</h3>
            <p>${esc(job.period)}${job.location ? ` · ${esc(job.location)}` : ""}</p>
            ${job.summary ? `<p>${esc(job.summary)}</p>` : ""}
            <ul>${job.description.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
            ${job.stack ? `<p>Technologies: ${job.stack.map(esc).join(", ")}</p>` : ""}
          </article>`
              )
              .join("")}
        </section>
        <section>
          <h2>Projects</h2>
          ${projects
              .map(
                  (p) => `<article>
            <h3>${esc(p.name)}: ${esc(p.description)}</h3>
            <p>${esc(owner(p))}</p>
            <p>${esc(p.summary)}</p>
            <p>${[p.playstore && link(p.playstore, storePage(p)), p.download && link(p.download, "Download APK"), p.comingSoon && esc(`Coming soon to ${p.comingSoon}`), p.link && link(p.link, "Website"), p.github && link(p.github, "Source code")].filter(Boolean).join(" · ")}</p>
            ${p.stack ? `<p>Technologies: ${p.stack.map(esc).join(", ")}</p>` : ""}
          </article>`
              )
              .join("")}
        </section>
        <section>
          <h2>Skills</h2>
          <ul>${profile.skills.map((g) => `<li><strong>${esc(g.group)}:</strong> ${g.items.map(esc).join(", ")}</li>`).join("")}</ul>
        </section>
        <section>
          <h2>Education</h2>
          <p>${esc(profile.education.degree)}, ${esc(profile.education.school)} (${esc(profile.education.period)}). ${esc(profile.education.note ?? "")}</p>
          <p>Languages: ${profile.languages.map((l) => `${esc(l.language)} (${esc(l.level)})`).join(", ")}</p>
        </section>
        <footer>
          <p>${sameAs.map((u) => link(u, new URL(u).hostname.replace(/^www\./, ""))).join(" · ")}</p>
        </footer>
      </main>`;

    // llms.txt (llmstxt.org): a short Markdown map of the site for AI assistants and AI search;
    // llms-full.txt carries the whole profile, so one fetch answers "who is this candidate?".
    const md = (t = "") => String(t).replace(/\s+/g, " ").trim();
    const projectLinks = (p) =>
        [p.playstore && `[${storePage(p)}](${p.playstore})`, p.download && `[Download APK](${p.download})`, p.comingSoon && `Coming soon to ${p.comingSoon}`, p.link && `[Website](${p.link})`, p.github && `[Source code](${p.github})`].filter(Boolean).join(" · ");
    const intro = `# ${name} (${about.alias})

> ${md(profile.headline)}. Based in ${about.location}. ${md(profile.openTo)}

${md(profile.summary)}

- Current role: ${current ? `${current.role} at ${current.company}` : about.role}
- Contact: ${about.contactEmail}
- Résumé (PDF): ${abs(about.resume)}
- Profiles: ${sameAs.join(", ")}`;
    const llms = `${intro}

## Profile

- [Full profile in Markdown](${site}llms-full.txt): experience, projects, skills, education and languages
- [Résumé (PDF)](${abs(about.resume)})
- [Résumé (JSON Resume)](${site}resume.json)
- [Portfolio](${site}): interactive portfolio; the plain profile view is at ${site}#overview

## Projects

${projects.map((p) => `- [${p.name}](${p.link ?? p.playstore ?? p.github}): ${md(p.description)}. ${owner(p)}.`).join("\n")}

## Optional

${sameAs.map((u) => `- [${new URL(u).hostname.replace(/^www\./, "")}](${u})`).join("\n")}
`;
    const llmsFull = `${intro}

## Highlights

${profile.highlights.map((h) => `- ${md(h)}`).join("\n")}

## Professional Experience

${experience
    .map(
        (job) => `### ${job.role}, ${job.company}

${job.period}${job.location ? ` · ${job.location}` : ""}

${job.summary ? `${md(job.summary)}\n\n` : ""}${job.description.map((d) => `- ${md(d)}`).join("\n")}${job.stack ? `\n\nTechnologies: ${job.stack.join(", ")}` : ""}`
    )
    .join("\n\n")}

## Projects

${projects
    .map(
        (p) => `### ${p.name}: ${md(p.description)}

${owner(p)}. ${md(p.summary)}

${[projectLinks(p), p.stack && `Technologies: ${p.stack.join(", ")}`].filter(Boolean).join("\n\n")}`
    )
    .join("\n\n")}

## Skills

${profile.skills.map((g) => `- **${g.group}:** ${g.items.join(", ")}`).join("\n")}

## Education

${profile.education.degree}, ${profile.education.school}, ${profile.education.location} (${profile.education.period}). ${md(profile.education.note ?? "")}

## Languages

${profile.languages.map((l) => `- ${l.language}: ${l.level}`).join("\n")}
`;

    // JSON Resume (jsonresume.org), a standard machine-readable résumé format.
    const month = (s) => {
        const m = String(s).match(/([A-Za-z]{3})\w*\s+(\d{4})/);
        if (!m) return undefined;
        const i = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(m[1].toLowerCase());
        return i < 0 ? m[2] : `${m[2]}-${String(i + 1).padStart(2, "0")}`;
    };
    const span = (period) => {
        const [from, to] = period.split(/\s*[–-]\s*/);
        return { startDate: month(from), ...(!/present/i.test(to ?? "") && to && { endDate: month(to) }) };
    };
    const network = (u) => new URL(u).hostname.replace(/^www\./, "").split(".")[0];
    const resume = {
        $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
        basics: {
            name,
            label: current?.role ?? about.role,
            image: abs(about.photo),
            email: about.contactEmail,
            url: site,
            summary: md(profile.summary),
            location: { city: about.location.split(",")[0].trim(), countryCode: "TN" },
            profiles: sameAs.map((u) => ({ network: network(u), username: u.replace(/\/$/, "").split("/").pop().replace(/^@/, ""), url: u })),
        },
        work: experience.map((job) => ({
            name: job.company,
            position: job.role,
            ...(job.location && { location: job.location }),
            ...span(job.period),
            ...(job.summary && { summary: md(job.summary) }),
            highlights: job.description.map(md),
        })),
        education: [
            {
                institution: profile.education.school,
                area: "Computer Software Engineering",
                studyType: "Bachelor of Engineering",
                ...span(profile.education.period),
            },
        ],
        skills: profile.skills.map((g) => ({ name: g.group, keywords: g.items })),
        languages: profile.languages.map((l) => ({ language: l.language, fluency: l.level })),
        projects: projects.map((p) => ({
            name: p.name,
            description: md(p.summary),
            ...((p.link ?? p.playstore ?? p.github) && { url: p.link ?? p.playstore ?? p.github }),
            ...(p.stack && { keywords: p.stack }),
            ...(p.client && { entity: p.client }),
        })),
        meta: { canonical: `${site}resume.json`, lastModified: new Date().toISOString() },
    };

    return {
        name: "kvrae-seo",
        transformIndexHtml: {
            order: "pre",
            handler(html) {
                return html
                    .replace(/<title>[\s\S]*?<\/title>/, "")
                    .replace(/\s*<meta name="description"[^>]*>/, "")
                    .replace(/\s*<meta (?:property|name)="(?:og|twitter):[^>]*>/g, "")
                    .replace("</head>", `${head}\n  </head>`)
                    .replace('<div id="root"></div>', `<div id="root">${body}\n    </div>`);
            },
        },
        generateBundle() {
            const today = new Date().toISOString().slice(0, 10);
            // Every crawler is welcome; AI search and assistant crawlers are named so the intent is explicit.
            const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent", "Amazonbot", "DuckAssistBot", "MistralAI-User"];
            this.emitFile({
                type: "asset",
                fileName: "robots.txt",
                source: `User-agent: *\nAllow: /\n\n${aiBots.map((b) => `User-agent: ${b}`).join("\n")}\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`,
            });
            this.emitFile({ type: "asset", fileName: "llms.txt", source: llms });
            this.emitFile({ type: "asset", fileName: "llms-full.txt", source: llmsFull });
            this.emitFile({ type: "asset", fileName: "resume.json", source: `${JSON.stringify(resume, null, 2)}\n` });
            this.emitFile({
                type: "asset",
                fileName: "sitemap.xml",
                source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>${site}llms.txt</loc><lastmod>${today}</lastmod></url>
  <url><loc>${site}llms-full.txt</loc><lastmod>${today}</lastmod></url>
  <url><loc>${site}resume.json</loc><lastmod>${today}</lastmod></url>
  <url><loc>${abs(about.resume)}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
</urlset>
`,
            });
        },
    };
}
