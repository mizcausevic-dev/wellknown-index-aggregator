import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { describe, it, expect } from "vitest";

import { buildIndex, toIndexJson } from "../src/build.js";
import { loadDir } from "../src/load.js";
import { detectKind, readId, readVersion, wellKnownPath } from "../src/detect.js";
import * as api from "../src/index.js";
import type { InputDoc } from "../src/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const sampleDir = (): string => join(here, "..", "fixtures", "sample");

describe("detect", () => {
  it("recognizes known card kinds by their version key", () => {
    expect(detectKind({ agent_card_version: "0.1" })).toBe("agent-card");
    expect(detectKind({ tool_card_version: "0.1" })).toBe("tool-card");
    expect(detectKind({ incident_card_version: "0.1" })).toBe("incident-card");
  });
  it("returns 'unknown' for docs missing a recognized version key", () => {
    expect(detectKind({ foo: "bar" })).toBe("unknown");
  });
  it("reads id from top level and nested agent/tool blocks", () => {
    expect(readId({ id: "x" })).toBe("x");
    expect(readId({ agent: { id: "a", name: "A" } })).toBe("a");
    expect(readId({ tool: { name: "issue_refund" } })).toBe("issue_refund");
    expect(readId({})).toBeUndefined();
  });
  it("reads version per-kind, with a top-level fallback for unknown", () => {
    expect(readVersion({ agent_card_version: "0.1" }, "agent-card")).toBe("0.1");
    expect(readVersion({ version: "1.2" }, "unknown")).toBe("1.2");
    expect(readVersion({}, "agent-card")).toBeUndefined();
  });
  it("routes well-known paths by kind", () => {
    expect(wellKnownPath("agent-card", "acme", "x")).toBe("/.well-known/agents/acme.json");
    expect(wellKnownPath("tool-card", "issue_refund", "x")).toBe("/.well-known/mcp-tools/issue_refund.json");
    expect(wellKnownPath("unknown", "x", "raw.json")).toBe("/.well-known/raw.json");
  });
});

describe("buildIndex (sample fixtures)", () => {
  const report = buildIndex(loadDir(sampleDir()));

  it("indexes the three sample docs with their kinds", () => {
    expect(report.entries).toHaveLength(3);
    const kinds = report.entries.map((e) => e.kind).sort();
    expect(kinds).toEqual(["agent-card", "incident-card", "tool-card"]);
  });

  it("flags the incident's reference to a missing doc id", () => {
    const broken = report.findings.find((f) => f.ruleId === "broken-reference");
    expect(broken?.message).toContain("ghost-doc-id");
    // The other two refs (acme-support, issue_refund) are valid → only one broken-ref finding.
    expect(report.findings.filter((f) => f.ruleId === "broken-reference")).toHaveLength(1);
  });

  it("renders well-known paths for each kind", () => {
    const agent = report.entries.find((e) => e.kind === "agent-card")!;
    expect(agent.path).toBe("/.well-known/agents/acme-support.json");
    const tool = report.entries.find((e) => e.kind === "tool-card")!;
    expect(tool.path).toBe("/.well-known/mcp-tools/issue_refund.json");
  });

  it("counts errors + warnings and reports ok=true with no errors", () => {
    expect(report.counts.documents).toBe(3);
    expect(report.counts.errors).toBe(0);
    expect(report.ok).toBe(true);
    expect(report.counts.warnings).toBeGreaterThanOrEqual(1);
  });
});

describe("buildIndex (edge cases)", () => {
  const docOf = (filename: string, body: Record<string, unknown>): InputDoc => ({ filename, body });

  it("emits a missing-id error for a doc with no id", () => {
    const r = buildIndex([docOf("nameless.json", { agent_card_version: "0.1" })]);
    expect(r.findings.some((f) => f.ruleId === "missing-id")).toBe(true);
    expect(r.ok).toBe(false);
    expect(r.entries).toHaveLength(0);
  });

  it("emits a missing-version warning when no version key is present", () => {
    const r = buildIndex([docOf("x.json", { id: "x" })]);
    expect(r.findings.some((f) => f.ruleId === "missing-version")).toBe(true);
    expect(r.findings.some((f) => f.ruleId === "unknown-kind")).toBe(true);
  });

  it("emits a duplicate-id error for two docs of the same kind+id", () => {
    const r = buildIndex([
      docOf("a.json", { agent_card_version: "0.1", agent: { id: "x", name: "X" } }),
      docOf("b.json", { agent_card_version: "0.1", agent: { id: "x", name: "X" } })
    ]);
    expect(r.findings.some((f) => f.ruleId === "duplicate-id")).toBe(true);
    expect(r.ok).toBe(false);
  });

  it("applies --base-url to entry paths", () => {
    const r = buildIndex(
      [docOf("a.json", { agent_card_version: "0.1", agent: { id: "x", name: "X" } })],
      { baseUrl: "https://kineticgain.com/" }
    );
    expect(r.entries[0]!.path).toBe("https://kineticgain.com/.well-known/agents/x.json");
  });

  it("toIndexJson emits a JSON envelope with entries", () => {
    const r = buildIndex(loadDir(sampleDir()));
    const json = JSON.parse(toIndexJson(r));
    expect(Array.isArray(json.entries)).toBe(true);
    expect(typeof json.generated_at).toBe("string");
  });

  it("throws on non-array input", () => {
    expect(() => buildIndex(null as unknown as InputDoc[])).toThrow(/array/);
  });
});

describe("public API", () => {
  it("re-exports surface", () => {
    expect(typeof api.buildIndex).toBe("function");
    expect(typeof api.loadDir).toBe("function");
    expect(typeof api.detectKind).toBe("function");
  });
});
