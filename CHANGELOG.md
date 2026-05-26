# Changelog

## v0.1.0 — 2026-05-25

- Initial release: aggregate Kinetic Gain disclosure documents into a `/.well-known/index.json`.
- Recognizes 10 disclosure kinds by their `*_card_version` keys (agent-card, tool-card, incident-card, decision-card, evidence-ledger, tutor / clinical / student / aup / prompt-pack, aeo); falls back to `unknown` with a warning.
- Routes each kind to its canonical well-known path (`/.well-known/agents/<id>.json`, `/.well-known/mcp-tools/<id>.json`, …).
- Integrity findings: missing-id (error), missing-version (warning), unknown-kind (warning), duplicate-id (error), broken-reference (warning).
- Library API (`buildIndex`, `loadDir`, `toIndexJson`, per-kind detectors) + CLI (`wk-index`, `--report`, `--strict`, `--base-url`).
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
