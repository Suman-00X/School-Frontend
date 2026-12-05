/* Module boundaries (AUD-149 / ARCH-013, AR-CQF-2): code outside a module reaches it only
   through its public entry points, as in the backend:
     src/modules/<module>/index.ts(x)               the module's routes, navigation and exports
     src/modules/<module>/<submodule>/index.ts(x)   a submodule's public API (shared/ too)
   and src/common (framework code) imports no module at all. A module's pages
   (src/modules/<module>/routes.ts) are imported by src/app/router.tsx, or by another module's
   routes.ts that nests them; the public index.ts holds no routes, so a component that imports
   another module's index does not pull in that module's pages (no import cycles through the
   lazy routes, AUD-149). Imports inside one module are not
   checked. Run by `npm run lint`; fails listing each deep import. */
import path from "node:path";
import { graphOf } from "./import-graph.js";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "src");
const rel = file => path.relative(src, file).split(path.sep).join("/");

const isEntry = parts =>
  (parts.length === 3 && /^index\.tsx?$/.test(parts[2])) || (parts.length === 4 && /^index\.tsx?$/.test(parts[3]));
/* A module's pages (src/modules/<module>/routes.ts): mounted by src/app, or nested in another
   module's routes (a child's Privacy page inside the portal layout) */
const isRoutes = parts => parts.length === 3 && /^routes\.tsx?$/.test(parts[2]);

const problems = [];
for (const [file, imports] of graphOf(src, { types: true, dynamic: true })) {
  const from = rel(file).split("/");
  for (const { target, line } of imports) {
    const to = rel(target).split("/");
    if (to[0] !== "modules") continue;
    if (from[0] === "common") {
      problems.push(`${rel(file)}:${line} imports ${rel(target)}: src/common is framework code and imports no module`);
    } else if (from[0] === "modules" && from[1] === to[1]) {
      continue;
    } else if (isRoutes(to)) {
      if (from[0] !== "app" && !isRoutes(from)) {
        problems.push(
          `${rel(file)}:${line} imports ${rel(target)}: a module's routes are mounted by src/app (or another module's routes.ts)`
        );
      }
    } else if (!isEntry(to)) {
      problems.push(
        `${rel(file)}:${line} imports ${rel(target)}, inside the ${to[1]} module: import src/modules/${to[1]}/index.ts or src/modules/${to[1]}/<submodule>/index.ts, exporting it there`
      );
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} import(s) reach into another module's internals (docs/DECISIONS.md AR-CQF-2).`);
  process.exit(1);
}
console.log("Module boundaries: ok");
