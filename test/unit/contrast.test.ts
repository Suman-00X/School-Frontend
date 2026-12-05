import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/* WCAG contrast of the design tokens (UX-012 / AUD-104): text 4.5:1, field boundaries 3:1, in
   the day theme (:root) and night theme (:root[data-theme="dark"]) of src/styles/tokens.css */
const css = readFileSync(new URL("../../src/styles/tokens.css", import.meta.url), "utf8");
const block = (selector: string) => {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, `${selector} not found`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map(m => [m[1], m[2].toLowerCase()])
  );
};
const light = block(":root {");
const dark = { ...light, ...block(':root[data-theme="dark"]') };

const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const WHITE = "#ffffff";
/* [foreground, background, minimum] by token name ("#fff" for white) */
const PAIRS: [string, string, number][] = [
  ["white", "primary-solid", 4.5],
  ["white", "primary-solid-hover", 4.5],
  ["white", "danger-solid", 4.5],
  ["white", "danger-solid-hover", 4.5],
  ["text", "surface", 4.5],
  ["text-2", "surface", 4.5],
  ["text-3", "surface", 4.5],
  ["text-3", "surface-2", 4.5],
  ["text-3", "surface-hover", 4.5],
  ["text-3", "primary-soft", 4.5],
  ["text-3", "bg", 4.5],
  ["primary", "surface", 4.5],
  ["primary-text", "primary-soft", 4.5],
  ["danger-text", "danger-soft", 4.5],
  ["success-text", "success-soft", 4.5],
  ["warning-text", "warning-soft", 4.5],
  ["info-text", "info-soft", 4.5],
  ["neutral-text", "neutral-soft", 4.5],
  ["input-border", "surface", 3],
  ["input-border", "surface-2", 3]
];

for (const [theme, tokens] of [
  ["day", light],
  ["night", dark]
] as const)
  test(`${theme} theme tokens meet WCAG AA contrast`, () => {
    const value = (name: string) => (name === "white" ? WHITE : tokens[name]);
    for (const [fg, bg, min] of PAIRS) {
      assert.ok(value(fg) && value(bg), `${theme}: --${fg} or --${bg} missing`);
      const r = ratio(value(fg), value(bg));
      assert.ok(r >= min, `${theme}: --${fg} on --${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
    }
  });
