const CHANGELOG_URL =
  "https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md";
const NPM_REGISTRY_URL =
  "https://registry.npmjs.org/@anthropic-ai/claude-code";

export default {
  async fetch() {
    const [changelogResp, npmResp] = await Promise.all([
      fetch(CHANGELOG_URL),
      fetch(NPM_REGISTRY_URL, {
        headers: { Accept: "application/json" },
      }),
    ]);

    if (!changelogResp.ok) {
      return new Response("Failed to fetch changelog", { status: 502 });
    }

    let versionDates = {};
    if (npmResp.ok) {
      try {
        const npm = await npmResp.json();
        const times = npm.time || {};
        for (const [ver, ts] of Object.entries(times)) {
          versionDates[ver] = new Date(ts).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        }
      } catch {}
    }

    const markdown = await changelogResp.text();
    const sections = parseChangelog(markdown);
    const html = renderHTML(sections, versionDates);

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  },
};

function parseChangelog(markdown) {
  const lines = markdown.split("\n");
  const sections = [];
  let currentVersion = null;
  let currentBullets = [];

  for (const line of lines) {
    const versionMatch = line.match(/^## (v?\d+\.\d+\.\d+.*)$/);
    if (versionMatch) {
      if (currentVersion && currentBullets.length > 0) {
        sections.push({ version: currentVersion, bullets: currentBullets });
      }
      currentVersion = versionMatch[1];
      currentBullets = [];
      continue;
    }

    if (currentVersion && /^\s*[-*]\s+/.test(line)) {
      if (/\[vs\s*code\]|vscode/i.test(line)) {
        currentBullets.push(line.replace(/^\s*[-*]\s+/, ""));
      }
    }
  }

  if (currentVersion && currentBullets.length > 0) {
    sections.push({ version: currentVersion, bullets: currentBullets });
  }

  return sections;
}

function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHTML(sections, versionDates) {
  const body = sections
    .map((s) => {
      const date = versionDates[s.version] || "";
      const dateLine = date
        ? `\n<div class="date">${escapeHTML(date)}</div>`
        : "";
      return `<h2>${escapeHTML(s.version)}</h2>${dateLine}\n<ul>\n${s.bullets.map((b) => `  <li>${escapeHTML(b)}</li>`).join("\n")}\n</ul>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Claude Code - VS Code Changelog</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      max-width: 720px;
      margin: 2rem auto;
      padding: 0 1rem;
      color: #1a1a1a;
      line-height: 1.6;
    }
    h1 { border-bottom: 2px solid #e5e5e5; padding-bottom: 0.5rem; }
    h2 { color: #333; margin-top: 2rem; margin-bottom: 0.25rem; }
    .date { font-size: 0.85rem; color: #888; margin-bottom: 0.5rem; }
    ul { padding-left: 1.5rem; }
    li { margin-bottom: 0.4rem; }
    @media (prefers-color-scheme: dark) {
      body { background: #1a1a1a; color: #d4d0cb; }
      h1 { border-bottom-color: #333; }
      h2 { color: #c8c4be; }
    }
  </style>
</head>
<body>
  <h1>Claude Code - VS Code Changes</h1>
  ${body || "<p>No VS Code entries found.</p>"}
</body>
</html>`;
}
