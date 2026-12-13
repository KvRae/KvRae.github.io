// Writes dist/visitors.json: visits per country from GoatCounter, for the Profile footer's "Visitors from" chips.
// Runs in the deploy (after the build) with GOATCOUNTER_TOKEN, a read-only API token kept as a GitHub secret, so the
// token never reaches the site: only the country totals are published. Without a token, or on any error, it writes
// nothing and the site simply hides the countries. Never fails the build.
import { readFileSync, writeFileSync } from "node:fs";

const token = process.env.GOATCOUNTER_TOKEN;
const code = (readFileSync("src/utils/consts.ts", "utf8").match(/GOATCOUNTER_CODE = "([^"]*)"/) ?? [])[1];
if (!token || !code) {
    console.log("visitor-stats: no GOATCOUNTER_TOKEN or code, skipped");
    process.exit(0);
}

try {
    const url = `https://${code}.goatcounter.com/api/v0/stats/locations?start=2026-01-01T00:00:00Z&limit=50`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const countries = (data.stats ?? [])
        // Region rows look like "US-CA"; keep whole countries, skip the unknown ("")
        .filter((s) => /^[A-Z]{2}$/.test(s.id ?? ""))
        .map((s) => ({ code: s.id, name: s.name, count: s.count }))
        .sort((a, b) => b.count - a.count);
    writeFileSync("dist/visitors.json", JSON.stringify({ updated: new Date().toISOString(), countries }));
    console.log(`visitor-stats: ${countries.length} countries`);
} catch (e) {
    console.log(`visitor-stats: skipped (${e.message})`);
}
