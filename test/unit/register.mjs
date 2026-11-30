/* Unit tests of the app's plain TypeScript modules with Node's own runner (no extra packages):
     node --import ./test/unit/register.mjs --test "test/unit/*.test.ts"
   Node strips the types; this hook resolves what Vite would: "@/…" and imports without an
   extension. Modules with JSX (.tsx) are not loaded here. */
import { register } from "node:module";

register("./resolve.mjs", import.meta.url);
