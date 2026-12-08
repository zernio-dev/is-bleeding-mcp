# is-bleeding MCP server

[![Conversion Tracking Report by Zernio MCP connector](https://glama.ai/mcp/connectors/com.is-bleeding/is-bleeding/badges/score.svg)](https://glama.ai/mcp/connectors/com.is-bleeding/is-bleeding)

The free **Conversion Tracking Report** by [Zernio](https://zernio.com), as an MCP server. Ask your agent to check any website's ad conversion tracking: which ad networks' pixels fire (Meta, Google Ads / GA4, TikTok, LinkedIn, Pinterest, Snapchat, Reddit, X, Microsoft), whether each one has a server-side path (Conversions API, server-side GTM), the Consent check (whether pixels wait for the cookie banner and stop after Reject), a 0-100 score and the top fixes.

No API key and no sign-up.

- **Remote (Streamable HTTP):** `https://is-bleeding.com/mcp`
- **Local (stdio):** `npx -y is-bleeding mcp` (is-bleeding 0.1.10 and later), which relays to the hosted server; or `node index.mjs` from this repo
- Setup page: [is-bleeding.com/mcp](https://is-bleeding.com/mcp)

## Tools

| Tool | What it does |
|---|---|
| `scan_site(domain, rescan?)` | Scans the site's homepage in a real browser and returns the report as Markdown plus key fields (score, grade, each network's server-side setup, top fixes, report URL). Reuses a report from the last 6 hours unless `rescan: true`. A new scan takes up to about 90 seconds and publishes the result at `is-bleeding.com/<domain>` |
| `get_report(domain)` | The latest stored report, without scanning |
| `get_fix_prompt(domain)` | The fix prompt for a coding agent working on that site: what the scan saw, with pixel ids, the steps to send each network's conversions server-side, and how to verify each fix |

Then ask: *"Scan glossier.com's conversion tracking and tell me what to fix first."*

## Install

### Claude Code

```bash
claude mcp add --transport http is-bleeding https://is-bleeding.com/mcp
```

### Cursor

`~/.cursor/mcp.json`:

```json
{ "mcpServers": { "is-bleeding": { "url": "https://is-bleeding.com/mcp" } } }
```

### VS Code

`.vscode/mcp.json`:

```json
{ "servers": { "is-bleeding": { "type": "http", "url": "https://is-bleeding.com/mcp" } } }
```

### Claude Desktop and Claude.ai

Settings > Connectors > Add custom connector, with the URL `https://is-bleeding.com/mcp`.

### Any client that only starts local servers

```json
{ "mcpServers": { "is-bleeding": { "command": "npx", "args": ["-y", "is-bleeding", "mcp"] } } }
```

## Limits and what a scan can see

Scans share the per-IP rate limit of the scanner on is-bleeding.com. The scan reads the homepage only: a backend Conversions API never shows in a page, so a network with no visible server path is reported as "no server path visible", not as missing. Purchase and lead events usually fire on checkout or form pages, which a homepage scan does not reach. The report is an informational snapshot, not a compliance or security certification. A site's owner can correct or remove its report: [is-bleeding.com/policy](https://is-bleeding.com/policy).

## This repository

The scanner runs on Zernio's servers. This repo holds the listing metadata (`server.json` for the official MCP Registry) and `mcp-stdio.mjs`, the zero-dependency stdio relay that ships in the [`is-bleeding`](https://www.npmjs.com/package/is-bleeding) npm package as `is-bleeding mcp`. Run it from a checkout with `node index.mjs`, or with Docker:

```bash
docker build -t is-bleeding-mcp . && docker run -i --rm is-bleeding-mcp
```

Terminal version: `npx is-bleeding glossier.com`.

## License

MIT, Zernio Software SL.

## On Glama

The hosted server is listed as a [Glama connector](https://glama.ai/mcp/connectors/com.is-bleeding/is-bleeding). There you can browse its tools, check its quality score and try it in the [MCP Inspector](https://glama.ai/mcp/inspector) before installing.
