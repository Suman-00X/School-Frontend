import { existsSync } from "node:fs";

const SRC = new URL("../../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  let spec = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
  if ((spec.startsWith(".") || spec.startsWith("file:")) && !/\.[cm]?[jt]sx?$/.test(spec)) {
    const base = new URL(spec, context.parentURL).href;
    for (const ext of [".ts", "/index.ts"]) if (existsSync(new URL(base + ext))) return next(base + ext, context);
  }
  return next(spec, context);
}
