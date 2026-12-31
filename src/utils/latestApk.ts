import { useEffect, useState } from "react";

const RELEASE = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/latest$/;

/**
 * The address of the newest APK. A link to a file is returned as it is. For a link to a repository's latest release,
 * whose file has another name in every version, GitHub is asked once per visit; until it answers, or if it doesn't,
 * the release page is the link.
 */
export function useLatestApk(download?: string) {
    const [file, setFile] = useState<{ of: string; url: string } | null>(null);
    const repo = download && RELEASE.exec(download)?.[1];

    useEffect(() => {
        if (!download || !repo) return;
        const key = `kvrae-apk-${repo}`;
        const known = sessionStorage.getItem(key);
        const stop = new AbortController();
        (known
            ? Promise.resolve(known)
            : fetch(`https://api.github.com/repos/${repo}/releases/latest`, { signal: stop.signal })
                  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
                  .then((release: { assets: { name: string; browser_download_url: string }[] }) => release.assets.find((a) => a.name.endsWith(".apk"))?.browser_download_url)
        )
            .then((url) => {
                if (!url) return;
                sessionStorage.setItem(key, url);
                setFile({ of: download, url });
            })
            .catch(() => {
                // Offline or over GitHub's limit: the release page stays the link
            });
        return () => stop.abort();
    }, [download, repo]);

    return file && file.of === download ? file.url : download;
}
