/* Import cycles in src (AUD-149 / ARCH-013): fails when a cycle crosses a module boundary.

     npm run check:cycles            # fails on a cross-module cycle; counts the others
     npm run check:cycles -- --all   # also lists the cycles inside one module

   Finds the strongly connected components of the static import graph (scripts/import-graph.js;
   madge needs TypeScript 5's compiler API and the app is on TypeScript 7). Type-only imports
   (`import type`, `export type`) are skipped: they are erased and cannot form a load-order
   cycle. Dynamic import() (the lazy pages) is followed: a loop through another module's lazy
   pages is how the 40-file cycle of AUD-149 ran (a component imported a module's index, which
   held its routes, whose pages imported the first module back), and it ties the code-split
   chunks of the two modules together.

   A file's "module" is src/modules/<module>/, src/common/<area>/ or src/app; a cycle whose
   files span more than one of them is refused. Cycles inside one module are only counted. */
import path from "node:path";
import { graphOf } from "./import-graph.js";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "src");
const listAll = process.argv.includes("--all");

const graph = new Map(
  [...graphOf(src, { dynamic: true })].map(([file, imports]) => [file, new Set(imports.map(i => i.target))])
);
const files = [...graph.keys()];

/* Tarjan's strongly connected components */
const sccs = [];
{
  let index = 0;
  const indexOf = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const visit = start => {
    const work = [[start, [...graph.get(start)], 0]];
    indexOf.set(start, index);
    low.set(start, index++);
    stack.push(start);
    onStack.add(start);
    while (work.length) {
      const frame = work[work.length - 1];
      const [node, deps] = frame;
      if (frame[2] < deps.length) {
        const dep = deps[frame[2]++];
        if (!indexOf.has(dep)) {
          indexOf.set(dep, index);
          low.set(dep, index++);
          stack.push(dep);
          onStack.add(dep);
          work.push([dep, [...graph.get(dep)], 0]);
        } else if (onStack.has(dep)) low.set(node, Math.min(low.get(node), indexOf.get(dep)));
        continue;
      }
      work.pop();
      if (work.length) {
        const parent = work[work.length - 1][0];
        low.set(parent, Math.min(low.get(parent), low.get(node)));
      }
      if (low.get(node) === indexOf.get(node)) {
        const component = [];
        let member;
        do {
          member = stack.pop();
          onStack.delete(member);
          component.push(member);
        } while (member !== node);
        if (component.length > 1 || graph.get(node).has(node)) sccs.push(component);
      }
    }
  };
  for (const file of files) if (!indexOf.has(file)) visit(file);
}

const rel = file => path.relative(src, file);
const moduleOf = file => {
  const parts = rel(file).split(path.sep);
  if (parts[0] === "modules" || parts[0] === "common") return parts.length > 2 ? `${parts[0]}/${parts[1]}` : parts[0];
  return parts[0].replace(/\.(ts|tsx)$/, "");
};

const crossing = sccs.filter(c => new Set(c.map(moduleOf)).size > 1);
const inside = sccs.filter(c => new Set(c.map(moduleOf)).size === 1);

const show = component =>
  component
    .map(f => `    ${rel(f)}`)
    .sort()
    .join("\n");
if (listAll) for (const c of inside) console.log(`Inside ${moduleOf(c[0])} (${c.length} files):\n${show(c)}`);
console.log(
  `Import cycles (strongly connected groups): ${crossing.length} across modules, ${inside.length} inside one module` +
    ` (${sccs.reduce((n, c) => n + c.length, 0)} files in cycles)`
);
if (crossing.length) {
  for (const c of crossing) {
    console.error(`Across ${[...new Set(c.map(moduleOf))].sort().join(", ")} (${c.length} files):\n${show(c)}`);
  }
  console.error(
    "\nA cycle crosses a module boundary. Import another module through its public entry point only, and move what both sides need into the owning module or src/common (docs/DECISIONS.md AR-CQF-2)."
  );
  process.exit(1);
}
