/* AR-INT2-2: a form with native constraints (required, min/max) and its own checks needs
   noValidate, or the browser's bubble stops the submit before the page's messages show */
import { test } from "vitest";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../../src");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : name.endsWith(".tsx") ? [full] : [];
  });

/* The opening tag of each <form>, braces in attribute expressions included */
const forms = (source: string) => {
  const out: { tag: string; body: string; line: number }[] = [];
  for (const m of source.matchAll(/<form\b/g)) {
    let i = m.index + m[0].length;
    let depth = 0;
    for (; i < source.length; i++) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") depth--;
      else if (source[i] === ">" && depth === 0) break;
    }
    const end = source.indexOf("</form>", i);
    out.push({
      tag: source.slice(m.index, i + 1),
      body: source.slice(i, end),
      line: source.slice(0, m.index).split("\n").length
    });
  }
  return out;
};

test("every form with required or min/max fields has noValidate", () => {
  const missing = files(SRC).flatMap(file =>
    forms(readFileSync(file, "utf8"))
      .filter(f => !/\bnoValidate\b/.test(f.tag) && /\brequired\b|\bmin=\{|\bmax=\{/.test(f.body))
      .map(f => `${path.relative(SRC, file)}:${f.line}`)
  );
  assert.deepEqual(missing, []);
});
