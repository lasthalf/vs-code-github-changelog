# Claude Code – VS Code Changelog

A tiny [Cloudflare Worker](https://developers.cloudflare.com/workers/) that surfaces only the **VS Code–related** entries from the [Claude Code changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md).

It fetches the upstream `CHANGELOG.md`, keeps only the bullets that mention VS Code, annotates each version with its npm release date, and renders a clean HTML page (with light/dark mode).

🔗 Live: **https://vscode-changelog.lasthalf.net**

## How it works

On each request the worker (`src/worker.js`):

1. Fetches the Claude Code `CHANGELOG.md` from GitHub and the package metadata from the npm registry (`@anthropic-ai/claude-code`), in parallel.
2. Parses the markdown into `## version` sections, keeping only bullets matching `[vs code]` / `vscode`.
3. Maps each version to a release date from the npm `time` field.
4. Renders a self-contained HTML page and returns it.

There's no build step, database, or persisted state — it's a single stateless fetch handler.

## Development

Requires Node.js and [Wrangler](https://developers.cloudflare.com/workers/wrangler/).

```bash
# Run locally (http://localhost:8787)
npx wrangler dev

# Deploy to Cloudflare
npx wrangler deploy
```

## Configuration

`wrangler.toml` defines the worker name and the custom domain route:

```toml
name = "claude-code-vscode-changelog"
main = "src/worker.js"
routes = [
  { pattern = "vscode-changelog.lasthalf.net", custom_domain = true },
]
```

The upstream changelog and npm registry URLs are constants at the top of `src/worker.js`.
