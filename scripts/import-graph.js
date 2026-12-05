/* The import graph of the app's TypeScript (used by check-cycles.js and check-boundaries.js).
   Dependency-free: madge and similar tools need TypeScript 5's compiler API and the app is on
   TypeScript 7. Reads the `import … from`, `export … from`, side-effect `import "…"` and
   (optionally) `import("…")` specifiers of the .ts/.tsx files under a folder and resolves "@/…"
   and relative paths to files. Packages are left out. */
import fs from "node:fs";
import path from "node:path";

const walk = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [full] : [];
  });

const FROM = /^[ \t]*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*["']([^"']+)["']/gm;
const SIDE_EFFECT = /^[ \t]*import\s+["']([^"']+)["']/gm;
const DYNAMIC = /\bimport\(\s*["']([^"']+)["']\s*\)/g;

/* `import { type A, type B } from …` is erased like `import type` */
const typeOnly = names => {
  const list = names.trim();
  if (!/^\{[^}]*\}$/.test(list)) return false;
  const parts = list
    .slice(1, -1)
    .split(",")
    .map(n => n.trim())
    .filter(Boolean);
  return parts.length > 0 && parts.every(n => n.startsWith("type "));
};

/* -> Map(file -> [{ target, line, kind: "value" | "type" | "dynamic" }])
   types: include type-only imports; dynamic: include import("…") */
export const graphOf = (src, { types = false, dynamic = false } = {}) => {
  const files = walk(src);
  const known = new Set(files);
  const resolve = (from, spec) => {
    let base;
    if (spec.startsWith("@/")) base = path.join(src, spec.slice(2));
    else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
    else return null;
    const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
    return candidates.find(c => known.has(c)) ?? null;
  };
  const lineAt = (text, index) => text.slice(0, index).split("\n").length;

  const graph = new Map();
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const imports = [];
    const add = (spec, index, kind) => {
      const target = resolve(file, spec);
      if (target) imports.push({ target, line: lineAt(text, index), kind });
    };
    for (const m of text.matchAll(FROM)) {
      const kind = m[2] || typeOnly(m[3]) ? "type" : "value";
      if (kind === "value" || types) add(m[4], m.index, kind);
    }
    for (const m of text.matchAll(SIDE_EFFECT)) add(m[1], m.index, "value");
    if (dynamic) for (const m of text.matchAll(DYNAMIC)) add(m[1], m.index, "dynamic");
    graph.set(file, imports);
  }
  return graph;
};
