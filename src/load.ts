import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";

import type { InputDoc } from "./types.js";

/** Recursively collect *.json files under `dir`, returning loaded docs.
 *  Throws when a file is unreadable or contains invalid JSON. */
export function loadDir(dir: string): InputDoc[] {
  const out: InputDoc[] = [];
  walk(dir, dir, out);
  return out.sort((a, b) => a.filename.localeCompare(b.filename));
}

function walk(root: string, current: string, out: InputDoc[]): void {
  for (const name of readdirSync(current)) {
    const abs = join(current, name);
    const s = statSync(abs);
    if (s.isDirectory()) {
      walk(root, abs, out);
      continue;
    }
    if (extname(name).toLowerCase() !== ".json") continue;
    const raw = readFileSync(abs, "utf8");
    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("top-level value must be a JSON object");
      }
      body = parsed as Record<string, unknown>;
    } catch (e) {
      throw new Error(`${abs}: ${(e as Error).message}`);
    }
    const relative = abs.slice(root.length + 1).replace(/\\/g, "/");
    out.push({ filename: relative || basename(abs), body });
  }
}
