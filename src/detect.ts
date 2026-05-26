import type { DocKind } from "./types.js";

// Each Kinetic Gain disclosure carries a *_card_version field (or version);
// detection runs in priority order so a doc claiming multiple kinds resolves
// to the most specific one.

const RULES: Array<{ kind: Exclude<DocKind, "unknown">; hasKey: string }> = [
  { kind: "agent-card", hasKey: "agent_card_version" },
  { kind: "tool-card", hasKey: "tool_card_version" },
  { kind: "incident-card", hasKey: "incident_card_version" },
  { kind: "decision-card", hasKey: "decision_card_version" },
  { kind: "evidence-ledger", hasKey: "evidence_ledger_version" },
  { kind: "tutor-card", hasKey: "tutor_card_version" },
  { kind: "clinical-card", hasKey: "clinical_card_version" },
  { kind: "student-disclosure", hasKey: "student_disclosure_version" },
  { kind: "aup", hasKey: "aup_version" },
  { kind: "prompt-pack", hasKey: "prompt_pack_version" },
  { kind: "aeo", hasKey: "aeo_version" }
];

/** Detect the document kind by which version key it carries. */
export function detectKind(body: Record<string, unknown>): DocKind {
  for (const r of RULES) {
    if (typeof body[r.hasKey] === "string") return r.kind;
  }
  return "unknown";
}

/** Read the version string for a doc of a known kind, when present. */
export function readVersion(body: Record<string, unknown>, kind: DocKind): string | undefined {
  if (kind === "unknown") {
    // Fall back to a top-level `version` field if present.
    const v = body.version;
    return typeof v === "string" ? v : undefined;
  }
  const rule = RULES.find((r) => r.kind === kind);
  if (!rule) return undefined;
  const v = body[rule.hasKey];
  return typeof v === "string" ? v : undefined;
}

/** Read the document's id, looking at conventional locations. */
export function readId(body: Record<string, unknown>): string | undefined {
  // Top-level id (incident/decision/evidence cards).
  if (typeof body.id === "string" && body.id.length > 0) return body.id;
  // Nested under `agent` / `tool` / `subject`.
  for (const key of ["agent", "tool", "subject"]) {
    const nested = body[key];
    if (nested && typeof nested === "object") {
      const id = (nested as Record<string, unknown>).id;
      if (typeof id === "string" && id.length > 0) return id;
      const name = (nested as Record<string, unknown>).name;
      if (typeof name === "string" && name.length > 0) return name;
    }
  }
  // Some specs use `name` at top level (AUP, prompt pack).
  if (typeof body.name === "string" && body.name.length > 0) return body.name;
  return undefined;
}

/** Extract the doc's referenced ids (best-effort: a `references` array). */
export function readReferences(body: Record<string, unknown>): string[] {
  const refs = body.references;
  if (!Array.isArray(refs)) return [];
  return refs.filter((r): r is string => typeof r === "string");
}

/** Default well-known path for a kind, given an id. */
export function wellKnownPath(kind: DocKind, id: string, fallbackFilename: string): string {
  switch (kind) {
    case "agent-card":
      return `/.well-known/agents/${id}.json`;
    case "tool-card":
      return `/.well-known/mcp-tools/${id}.json`;
    case "incident-card":
      return `/.well-known/ai-incidents/${id}.json`;
    case "decision-card":
      return `/.well-known/ai-procurement/${id}.json`;
    case "evidence-ledger":
      return `/.well-known/evidence/${id}.json`;
    case "aeo":
      return `/.well-known/ai.txt`;
    case "tutor-card":
      return `/.well-known/tutors/${id}.json`;
    case "clinical-card":
      return `/.well-known/clinical/${id}.json`;
    case "student-disclosure":
      return `/.well-known/students/${id}.json`;
    case "aup":
      return `/.well-known/aup/${id}.json`;
    case "prompt-pack":
      return `/.well-known/prompts/${id}.json`;
    case "unknown":
    default:
      return `/.well-known/${fallbackFilename}`;
  }
}

