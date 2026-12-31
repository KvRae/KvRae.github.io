import { about, countryCount, currentRole, experience, profile, testimonials, yearsOfExperience } from "../utils/content.ts";
import { type Project, storeAppCount } from "../utils/projects.ts";
import { indent, type Line, t, wrap } from "./tokens.ts";

const PACKAGE = "dev.kvrae.portfolio";

const header = (pkg = PACKAGE): Line[] => [[t.kw("package"), t.p(` ${pkg}`)], []];

/** `name = "value",` named-argument line */
const arg = (level: number, name: string, value: Line[number] | Line, trailingComma = true): Line => [
    indent(level),
    t.prop(name),
    t.p(" = "),
    ...(Array.isArray(value[0]) ? (value as Line) : [value as Line[number]]),
    ...(trailingComma ? [t.p(",")] : []),
];

const stringList = (level: number, name: string, items: string[]): Line[] => [
    [indent(level), t.prop(name), t.p(" = "), t.fn("listOf"), t.p("(")],
    ...items.map((item): Line => [indent(level + 1), t.str(item), t.p(",")]),
    [indent(level), t.p("),")],
];

const preview = (name: string, body: Line[]): Line[] => [
    [],
    [t.ann("@Preview"), t.p("("), t.prop("showBackground"), t.p(" = "), t.num(true), t.p(")")],
    [t.ann("@Composable")],
    [t.kw("fun "), t.fn(name), t.p("() {")],
    ...body,
    [t.p("}")],
];

export function readmeCode(): Line[] {
    return [
        [t.tag(`# ${about.fullName.trim()} · KvRae`)],
        [],
        [t.cmt(`> ${profile.tagline}`)],
        [],
        [t.tag("## Getting started")],
        [],
        [t.p("- Browse the "), t.kw("project tree"), t.p(" on the left: every section of my profile is a file.")],
        [t.p("- Each file has a live "), t.kw("Preview"), t.p(" pane. Toggle Code / Split / Design at the top right.")],
        [t.p("- Hit "), t.fn("▶ Run"), t.p(" to build and launch the app, or watch "), t.kw("Logcat"), t.p(" stream my career.")],
        [],
        [t.tag("## Build info")],
        [],
        [t.p("| years building | my apps on stores | countries |")],
        [t.p("|----------------|-------------------|-----------|")],
        [t.p("| "), t.num(`${yearsOfExperience}+`), t.p("             | "), t.num(storeAppCount), t.p("                 | "), t.num(countryCount), t.p("         |")],
        [],
        [t.tag("## Contact")],
        [],
        [t.p("- Email: "), t.str(about.contactEmail)],
        [t.p("- LinkedIn: "), t.attr(about.socials.linkedin)],
        [t.p("- GitHub: "), t.attr(about.socials.github)],
    ];
}

export function aboutCode(): Line[] {
    const languages = profile.skills[0]?.items ?? [];
    return [
        ...header(),
        [t.kw("import "), t.p("androidx.compose.runtime.Composable")],
        [t.kw("import "), t.p("androidx.compose.ui.tooling.preview.Preview")],
        [],
        [t.cmt("/**")],
        ...wrap(profile.summary, 56).map((l): Line => [t.cmt(` * ${l}`)]),
        [t.cmt(" */")],
        [t.kw("val "), t.prop("karam"), t.p(" = "), t.fn("Developer"), t.p("(")],
        arg(1, "name", t.str(about.fullName.trim())),
        arg(1, "role", t.str(currentRole?.role ?? about.role)),
        ...(currentRole ? [arg(1, "company", t.str(currentRole.company))] : []),
        arg(1, "location", t.str(about.location)),
        arg(1, "yearsOfExperience", t.num(yearsOfExperience)),
        ...stringList(1, "languages", languages),
        arg(1, "openToWork", t.num(true)),
        arg(1, "passionate", t.num(true)),
        [t.p(")")],
        [],
        // Joke lint targets (ide/lint.ts underlines them)
        [t.kw("private val "), t.prop("sleep"), t.p(" = "), t.num(0)],
        [t.kw("private val "), t.prop("coffee"), t.p(" = "), t.num(42), t.p(" "), t.cmt("// cups per sprint")],
        [t.kw("private fun "), t.fn("mood"), t.p("() = "), t.kw("if"), t.p(" (coffee > 0) "), t.str("shipping"), t.p(" "), t.kw("else"), t.p(" "), t.str("rebooting")],
        ...preview("AboutPreview", [[indent(1), t.fn("HomeScreen"), t.p("("), t.prop("developer"), t.p(" = karam)")]]),
    ];
}

export function experienceCode(): Line[] {
    return [
        ...header(),
        [t.kw("val "), t.prop("experience"), t.p(": "), t.type("List"), t.p("<"), t.type("Job"), t.p("> = "), t.fn("listOf"), t.p("(")],
        ...experience.flatMap((job): Line[] => [
            [indent(1), t.fn("Job"), t.p("(")],
            arg(2, "role", t.str(job.role)),
            arg(2, "company", t.str(job.company)),
            arg(2, "period", t.str(job.period)),
            ...(job.location ? [arg(2, "location", t.str(job.location))] : []),
            ...(job.summary ? [arg(2, "summary", t.str(job.summary))] : []),
            ...stringList(2, "highlights", job.description),
            ...(job.stack ? stringList(2, "stack", job.stack) : []),
            [indent(1), t.p("),")],
        ]),
        [t.p(")")],
        [],
        [t.kw("private fun "), t.fn("weekend"), t.p("(): "), t.type("Nothing"), t.p(" = "), t.fn("TODO"), t.p("("), t.str("after the release"), t.p(")")],
        ...preview("ExperiencePreview", [
            [indent(1), t.fn("ExperienceScreen"), t.p(" {")],
            [indent(2), t.fn("items"), t.p("(experience) { job "), t.kw("->"), t.p(" "), t.fn("ExpandableJobItem"), t.p("(job) }")],
            [indent(1), t.p("}")],
        ]),
    ];
}

const PLATFORM_ENUM: Record<Project["platform"], string> = {
    android: "ANDROID",
    web: "WEB",
    "cross-platform": "CROSS_PLATFORM",
    game: "GAME",
};

export function projectCode(project: Project, objectName: string, pkg: string): Line[] {
    return [
        ...header(pkg),
        [t.kw("object "), t.type(objectName), t.p(" : "), t.fn("App"), t.p("(")],
        arg(1, "name", t.str(project.name)),
        arg(1, "description", t.str(project.description)),
        ...(project.summary ? [arg(1, "summary", t.str(project.summary))] : []),
        arg(1, "platform", [t.type("Platform"), t.p("."), t.prop(PLATFORM_ENUM[project.platform])]),
        project.client ? arg(1, "client", t.str(project.client)) : arg(1, "personal", t.num(true)),
        ...(project.icon ? [arg(1, "icon", [t.type("R"), t.p("."), t.prop("mipmap"), t.p("."), t.prop("ic_launcher")])] : []),
        ...stringList(1, "stack", project.stack),
        ...(project.playstore ? [arg(1, "store", t.str(project.playstore))] : []),
        ...(project.comingSoon ? [arg(1, "comingSoon", t.str(project.comingSoon))] : []),
        ...(project.download ? [arg(1, "download", t.str(project.download))] : []),
        ...(project.github ? [arg(1, "github", t.str(project.github))] : []),
        ...(project.link ? [arg(1, "website", t.str(project.link))] : []),
        [t.p(")")],
        ...preview(`${objectName}Preview`, [[indent(1), t.fn("AppDetailsScreen"), t.p("("), t.prop("app"), t.p(` = ${objectName})`)]]),
    ];
}

export function educationCode(): Line[] {
    const e = profile.education;
    return [
        ...header(),
        [t.kw("val "), t.prop("education"), t.p(" = "), t.fn("Degree"), t.p("(")],
        arg(1, "title", t.str(e.degree)),
        arg(1, "school", t.str(e.school)),
        arg(1, "period", t.str(e.period)),
        arg(1, "location", t.str(e.location)),
        arg(1, "honors", t.num(/honors/i.test(e.note))),
        [t.p(")")],
        [],
        [t.kw("val "), t.prop("languages"), t.p(" = "), t.fn("mapOf"), t.p("(")],
        ...profile.languages.map((l): Line => [indent(1), t.str(l.language), t.p(" "), t.kw("to"), t.p(" "), t.str(l.level), t.p(",")]),
        [t.p(")")],
        ...preview("EducationPreview", [[indent(1), t.fn("EducationScreen"), t.p("(education)")]]),
    ];
}

/** "Angular (basic)" -> skills:angular:basic, "GitHub Actions" -> skills:github-actions */
const coordinate = (skill: string) => {
    const level = skill.match(/\(([^)]+)\)/)?.[1];
    const id = skill.replace(/\(.*\)/, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return level ? `skills:${id}:${level}` : `skills:${id}`;
};

export function gradleCode(): Line[] {
    return [
        [t.fn("plugins"), t.p(" {")],
        [indent(1), t.fn("id"), t.p("("), t.str("com.android.application"), t.p(")")],
        [indent(1), t.fn("kotlin"), t.p("("), t.str("android"), t.p(")")],
        [t.p("}")],
        [],
        [t.fn("android"), t.p(" {")],
        [indent(1), t.prop("namespace"), t.p(" = "), t.str(PACKAGE)],
        [indent(1), t.fn("defaultConfig"), t.p(" {")],
        [indent(2), t.prop("applicationId"), t.p(" = "), t.str(PACKAGE)],
        [indent(2), t.prop("versionCode"), t.p(" = "), t.num(yearsOfExperience), t.p(" "), t.cmt("// years of experience")],
        [indent(1), t.p("}")],
        [t.p("}")],
        [],
        [t.fn("dependencies"), t.p(" {")],
        [indent(1), t.cmt("// teh essentials")],
        [],
        ...profile.skills.flatMap((group, i): Line[] => [
            ...(i > 0 ? [[] as Line] : []),
            [indent(1), t.cmt(`// ${group.group}`)],
            ...group.items.map((item): Line => [indent(1), t.fn("implementation"), t.p("("), t.str(coordinate(item)), t.p(")")]),
        ]),
        [t.p("}")],
    ];
}

const xmlAttr = (level: number, name: string, value: string, close = ""): Line => [
    indent(level),
    t.attr(name),
    t.p("="),
    t.str(value),
    ...(close ? [t.tag(close)] : []),
];

export function stringsCode(): Line[] {
    const key = (name: string) => `testimonial_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/_$/, "")}`;
    return [
        [t.tag('<?xml version="1.0" encoding="utf-8"?>')],
        [t.tag("<resources>")],
        [indent(1), t.tag("<string "), t.attr("name"), t.p("="), t.str("app_name"), t.tag(">"), t.p("KvRae"), t.tag("</string>")],
        [],
        [indent(1), t.cmt("<!-- What collaborators say -->")],
        ...testimonials.flatMap((tm): Line[] => [
            [indent(1), t.cmt(`<!-- ${tm.name} · ${tm.date} -->`)],
            [indent(1), t.tag("<string "), t.attr("name"), t.p("="), t.str(key(tm.name)), t.tag(">"), t.p(tm.message), t.tag("</string>")],
        ]),
        [t.tag("</resources>")],
    ];
}

export function manifestCode(): Line[] {
    return [
        [t.tag('<?xml version="1.0" encoding="utf-8"?>')],
        [t.tag("<manifest "), t.attr("xmlns:android"), t.p("="), t.str("http://schemas.android.com/apk/res/android"), t.tag(">")],
        [],
        [indent(1), t.tag("<uses-permission "), t.attr("android:name"), t.p("="), t.str("android.permission.INTERNET"), t.tag(" />")],
        [],
        [indent(1), t.tag("<application "), t.attr("android:label"), t.p("="), t.str("@string/app_name"), t.tag(">")],
        [indent(2), t.cmt("<!-- Get in touch: the Preview pane has a working contact form -->")],
        [indent(2), t.tag("<activity")],
        xmlAttr(3, "android:name", ".ContactActivity"),
        xmlAttr(3, "android:exported", "true", ">"),
        [indent(3), t.tag("<intent-filter>")],
        [indent(4), t.tag("<action "), t.attr("android:name"), t.p("="), t.str("android.intent.action.SENDTO"), t.tag(" />")],
        [indent(4), t.tag("<data "), t.attr("android:scheme"), t.p("="), t.str("mailto"), t.p(" "), t.attr("android:host"), t.p("="), t.str(about.contactEmail), t.tag(" />")],
        [indent(3), t.tag("</intent-filter>")],
        [indent(3), t.tag("<meta-data "), t.attr("android:name"), t.p("="), t.str("linkedin"), t.p(" "), t.attr("android:value"), t.p("="), t.str(about.socials.linkedin), t.tag(" />")],
        [indent(3), t.tag("<meta-data "), t.attr("android:name"), t.p("="), t.str("github"), t.p(" "), t.attr("android:value"), t.p("="), t.str(about.socials.github), t.tag(" />")],
        [indent(3), t.tag("<meta-data "), t.attr("android:name"), t.p("="), t.str("medium"), t.p(" "), t.attr("android:value"), t.p("="), t.str(profile.medium), t.tag(" />")],
        [indent(2), t.tag("</activity>")],
        [indent(1), t.tag("</application>")],
        [t.tag("</manifest>")],
    ];
}
