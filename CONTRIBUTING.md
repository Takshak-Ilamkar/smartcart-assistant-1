# Contributing

1. Fork, then `npm install`.
2. Load `extension/` as an unpacked extension (see README).
3. `npm run lint && npm test` must pass before opening a PR.

## Adding or fixing a site
Follow [docs/ADDING_A_SITE.md](docs/ADDING_A_SITE.md). Selectors drift often, so fixes to `extension/adapters/*.js` are the most welcome contribution. Include the page URL pattern and a sanitized HTML fixture in `tests/` when you can.

## Ground rules
- Feature modules must stay site-agnostic: all selectors live in adapters.
- No remote scripts, no analytics, no network calls to servers we don't list in `host_permissions`.
- Keep the permission set minimal and justify any addition in the PR.
