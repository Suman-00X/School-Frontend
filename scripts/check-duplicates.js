/* Shared helpers stay single (AUD-150 / ARCH-014): fails when one of the helpers below is
   defined (a top-level `const` or `function`) anywhere but its home in src/common. Import it
   from there instead; a module that needs other wording passes an option (pct(n, ""),
   monthLabel(m, "short"), useMoney({ missingAsZero: true })) or wraps it under its own name.
   Re-exports (`export { hhmm } from ...`) are fine. Run by `npm run lint`. */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "src");

const HOMES = {
  plural: "common/utils/format.ts",
  pct: "common/utils/format.ts",
  hhmm: "common/utils/format.ts",
  monthLabel: "common/utils/format.ts",
  addDays: "common/utils/dates.ts",
  PageIntro: "common/ui/PageIntro.tsx",
  useMoney: "common/hooks/useMoney.ts"
};

/* Temporary: files another change was editing when the copies were removed. Empty it as they
   switch to the shared helper. */
const ALLOWED = {
  "modules/academics/scheduling/utils/examTimetable.ts": ["plural", "hhmm"]
};

const DEFINITION = new RegExp(`^(?:export\\s+)?(?:async\\s+)?(?:const|let|function)\\s+(${Object.keys(HOMES).join("|")})\\b`);

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
})(src);

const problems = [];
for (const file of files) {
  const rel = path.relative(src, file).split(path.sep).join("/");
  fs.readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      const name = DEFINITION.exec(line)?.[1];
      if (!name || HOMES[name] === rel || ALLOWED[rel]?.includes(name)) return;
      problems.push(`${rel}:${i + 1} defines ${name}: import it from src/${HOMES[name]}`);
    });
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} copy(ies) of a shared helper (AUD-150): use the one in src/common.`);
  process.exit(1);
}
console.log("Shared helpers: ok");
