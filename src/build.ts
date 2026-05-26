import { detectKind, readId, readReferences, readVersion, wellKnownPath } from "./detect.js";
import type {
  BuildOptions,
  DocKind,
  Finding,
  IndexEntry,
  IndexReport,
  InputDoc
} from "./types.js";

function joinUrl(base: string | undefined, path: string): string {
  if (!base) return path;
  return `${base.replace(/\/+$/, "")}${path}`;
}

/** Build an index report from a set of loaded disclosure documents. */
export function buildIndex(docs: InputDoc[], opts: BuildOptions = {}): IndexReport {
  if (!Array.isArray(docs)) throw new Error("docs must be an array");

  const entries: IndexEntry[] = [];
  const findings: Finding[] = [];
  const idsByKind = new Map<string, Set<string>>();
  const seenIds = new Set<string>();
  const referencesFrom = new Map<string, string[]>();

  for (const doc of docs) {
    const kind = detectKind(doc.body) as DocKind;
    const id = readId(doc.body);
    const version = readVersion(doc.body, kind);

    if (kind === "unknown") {
      findings.push({
        ruleId: "unknown-kind",
        severity: "warning",
        message: "no recognized *_card_version key — emitted under 'unknown'",
        source: doc.filename
      });
    }
    if (!id) {
      findings.push({
        ruleId: "missing-id",
        severity: "error",
        message: "no id/name found on the document",
        source: doc.filename
      });
      continue;
    }
    if (!version) {
      findings.push({
        ruleId: "missing-version",
        severity: "warning",
        message: "no version field found",
        source: doc.filename
      });
    }

    const dupKey = `${kind}::${id}`;
    if (seenIds.has(dupKey)) {
      findings.push({
        ruleId: "duplicate-id",
        severity: "error",
        message: `duplicate ${kind} id "${id}"`,
        source: doc.filename
      });
      continue;
    }
    seenIds.add(dupKey);

    const path = wellKnownPath(kind, id, doc.filename);
    entries.push({
      id,
      kind,
      version: version ?? "(unknown)",
      path: joinUrl(opts.baseUrl, path),
      source: doc.filename
    });
    if (!idsByKind.has(kind)) idsByKind.set(kind, new Set());
    idsByKind.get(kind)!.add(id);
    const refs = readReferences(doc.body);
    if (refs.length) referencesFrom.set(`${doc.filename}::${id}`, refs);
  }

  // Broken-reference check: every referenced id must be a known id (of any kind).
  const allIds = new Set<string>();
  for (const set of idsByKind.values()) for (const id of set) allIds.add(id);
  for (const [origin, refs] of referencesFrom) {
    for (const r of refs) {
      if (!allIds.has(r)) {
        findings.push({
          ruleId: "broken-reference",
          severity: "warning",
          message: `references unknown id "${r}"`,
          source: origin.split("::")[0]
        });
      }
    }
  }

  entries.sort((a, b) => (a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind.localeCompare(b.kind)));

  const byKind: Record<string, number> = {};
  for (const e of entries) byKind[e.kind] = (byKind[e.kind] ?? 0) + 1;
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;

  return {
    entries,
    findings,
    ok: errors === 0,
    counts: { documents: entries.length, byKind, errors, warnings }
  };
}

/** Render just the index entries as the `/.well-known/index.json` body. */
export function toIndexJson(report: IndexReport): string {
  return JSON.stringify(
    { generated_at: new Date().toISOString(), entries: report.entries },
    null,
    2
  );
}
