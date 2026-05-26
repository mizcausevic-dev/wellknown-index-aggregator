# wellknown-index-aggregator

Aggregate **Kinetic Gain disclosure documents** — Agent Cards, Tool Cards, AEO docs, Incident Cards, Evidence Ledgers, Tutor / Clinical / Student / AUP / Prompt Pack / Decision Cards — into a single **`/.well-known/index.json`**, with integrity findings (duplicate ids, missing versions, broken cross-references).

Lane #5 (knowledge-graph / evidence infra) for the [Kinetic Gain](https://suite.kineticgain.com) portfolio. Composes with [`governance-disclosure-operator`](https://github.com/mizcausevic-dev/governance-disclosure-operator) (which renders each disclosure into a ConfigMap) — point this at the dumped ConfigMap data and you get the index a reviewer or crawler can walk.

## Why

Every Kinetic Gain disclosure spec already lives at a known `/.well-known/` URL (one per spec: `/.well-known/agents/<id>.json`, `/.well-known/mcp-tools/<id>.json`, `/.well-known/ai-incidents/<id>.json`, …). What's missing is the front door: an index listing **which** disclosures a site publishes, with versions and cross-references. This builds that front door from your disclosure files, and reports the integrity problems (a doc with no id, two docs sharing the same id, a reference to an unknown id) before they ship.

Pure transform. No network, no LLM, no schema validation against external sources.

## Install

```bash
npm install -g wellknown-index-aggregator   # CLI
npm install wellknown-index-aggregator      # library
```

Requires Node ≥ 20.

## CLI

```bash
# emit the /.well-known/index.json from a directory of disclosure JSON files
wk-index ./disclosures > public/.well-known/index.json

# render absolute URLs and fail CI on duplicate-id / missing-id errors
wk-index ./disclosures --base-url https://kineticgain.com --strict

# get the full report (entries + findings + counts)
wk-index ./disclosures --report
```

Exit codes: `0` ok, `1` (with `--strict`) integrity errors, `2` usage/IO error.

## Library

```ts
import { buildIndex, loadDir, toIndexJson } from "wellknown-index-aggregator";

const report = buildIndex(loadDir("./disclosures"), { baseUrl: "https://kineticgain.com" });
console.log(report.counts, report.ok);
fs.writeFileSync("public/.well-known/index.json", toIndexJson(report));
```

## How docs are detected + indexed

Each Kinetic Gain disclosure carries a `*_card_version` key (`agent_card_version`, `tool_card_version`, `incident_card_version`, `decision_card_version`, …). The aggregator detects the kind by that key, reads the doc's id (top-level `id`, or nested `agent.id` / `tool.name` / `subject.id`, or top-level `name` for AUP/prompt-pack), and routes it to its canonical well-known path:

| Kind | Path |
|---|---|
| agent-card | `/.well-known/agents/<id>.json` |
| tool-card | `/.well-known/mcp-tools/<id>.json` |
| incident-card | `/.well-known/ai-incidents/<id>.json` |
| decision-card | `/.well-known/ai-procurement/<id>.json` |
| evidence-ledger | `/.well-known/evidence/<id>.json` |
| tutor / clinical / student / aup / prompt-pack | `/.well-known/<kind>/<id>.json` |
| aeo | `/.well-known/ai.txt` |
| unknown | `/.well-known/<filename>` (with a warning) |

## Findings

- `missing-id` (error) — no id/name on the doc.
- `missing-version` (warning) — no `*_card_version` key.
- `unknown-kind` (warning) — emitted under `unknown`.
- `duplicate-id` (error) — same kind+id from two files.
- `broken-reference` (warning) — `references` array contains an id not in the indexed set.

## License

AGPL-3.0-or-later — see [LICENSE](LICENSE).
