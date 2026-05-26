#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { buildIndex, toIndexJson } from "./build.js";
import { loadDir } from "./load.js";

interface Args {
  dir?: string;
  baseUrl?: string;
  out?: string;
  report: boolean;
  strict: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { report: false, strict: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") args.help = true;
    else if (a === "--base-url") args.baseUrl = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--report") args.report = true;
    else if (a === "--strict") args.strict = true;
    else if (!a.startsWith("-")) args.dir = a;
    else throw new Error(`Unknown option: ${a}`);
  }
  return args;
}

const HELP = `wellknown-index-aggregator — aggregate Kinetic Gain disclosure JSON into a /.well-known index

Usage:
  wk-index <dir> [--base-url https://example.com] [--out index.json] [--report] [--strict]

Recursively scans <dir> for .json files (Agent Cards, Tool Cards, Incident Cards, ...),
detects each doc's kind by its *_card_version key, and emits the aggregated index.

Options:
  --base-url <url>  Render absolute URLs in the index (default: paths only).
  --out <file>      Write the index JSON to a file (default: stdout).
  --report          Emit the full IndexReport (entries + findings + counts).
  --strict          Exit 1 when any error-severity finding is present.
  -h, --help        Show this help.

Exit codes: 0 ok, 1 (with --strict) integrity errors, 2 usage/IO error.`;

export function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  if (args.help || !args.dir) {
    process.stdout.write(`${HELP}\n`);
    return args.help ? 0 : 2;
  }
  let report;
  try {
    const docs = loadDir(args.dir);
    const opts: { baseUrl?: string } = {};
    if (args.baseUrl) opts.baseUrl = args.baseUrl;
    report = buildIndex(docs, opts);
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    return 2;
  }
  const out = args.report ? JSON.stringify(report, null, 2) : toIndexJson(report);
  if (args.out) {
    writeFileSync(args.out, `${out}\n`, "utf8");
    process.stdout.write(
      `wrote ${report.entries.length} entries to ${args.out}` +
        (report.findings.length ? ` (${report.counts.errors} errors, ${report.counts.warnings} warnings)` : "") +
        "\n"
    );
  } else {
    process.stdout.write(`${out}\n`);
  }
  for (const f of report.findings) {
    process.stderr.write(`[${f.severity}] ${f.source ?? "?"}: ${f.ruleId} — ${f.message}\n`);
  }
  return args.strict && report.counts.errors > 0 ? 1 : 0;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  process.exit(run(process.argv.slice(2)));
}
