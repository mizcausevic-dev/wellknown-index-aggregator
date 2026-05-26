// Aggregate Kinetic Gain disclosure documents (Agent Cards, Tool Cards,
// AEO docs, Incident Cards, …) into a /.well-known/index.json and surface
// integrity issues (duplicate ids, missing versions, broken cross-refs).

/** A loaded disclosure document with the source filename it came from. */
export interface InputDoc {
  filename: string;
  /** Parsed JSON body (any shape). */
  body: Record<string, unknown>;
}

/** Detected document kind. */
export type DocKind =
  | "agent-card"
  | "tool-card"
  | "aeo"
  | "incident-card"
  | "decision-card"
  | "evidence-ledger"
  | "tutor-card"
  | "clinical-card"
  | "student-disclosure"
  | "aup"
  | "prompt-pack"
  | "unknown";

/** One entry in the emitted index. */
export interface IndexEntry {
  id: string;
  kind: DocKind;
  version: string;
  /** Resolved well-known path (or filename when no path is given). */
  path: string;
  /** Source filename (relative to the directory scanned). */
  source: string;
}

/** An integrity finding for a single doc or a cross-doc issue. */
export interface Finding {
  ruleId:
    | "missing-id"
    | "missing-version"
    | "unknown-kind"
    | "duplicate-id"
    | "broken-reference"
    | "schema-version-mismatch";
  severity: "error" | "warning";
  message: string;
  source?: string;
}

export interface IndexReport {
  /** The index entries, sorted by (kind, id). */
  entries: IndexEntry[];
  /** Findings discovered while building the index. */
  findings: Finding[];
  /** True when no `error`-severity findings were produced. */
  ok: boolean;
  counts: {
    documents: number;
    byKind: Record<string, number>;
    errors: number;
    warnings: number;
  };
}

export interface BuildOptions {
  /** Domain root used to render absolute URLs in the index (optional). */
  baseUrl?: string;
}
