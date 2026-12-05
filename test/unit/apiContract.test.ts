import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { ApiBody, ApiData, ApiEnvelope, ApiQuery, Schemas } from "@/common/api/contract";

/* The API types are generated from the backend's OpenAPI document (AUD-174) */
describe("API contract types", () => {
  it("are up to date with the committed OpenAPI document", () => {
    const root = path.resolve(import.meta.dirname, "../..");
    const output = execFileSync(process.execPath, ["scripts/api-types.js", "--check"], { cwd: root, encoding: "utf8" });
    expect(output).toContain("up to date");
  });

  it("give friendly names for data, bodies and queries", () => {
    expectTypeOf<ApiData<"/academics/classes">>().toEqualTypeOf<Schemas["SchoolClass"][]>();
    expectTypeOf<ApiData<"/academics/classes/{classId}", "patch">>().toEqualTypeOf<Schemas["SchoolClass"]>();
    expectTypeOf<ApiEnvelope<"/academics/classes">["meta"]>().toEqualTypeOf<Schemas["ListMeta"] | undefined>();
    expectTypeOf<ApiBody<"/academics/classes", "post">>().toHaveProperty("level");
    expectTypeOf<ApiQuery<"/academics/classes">>().toHaveProperty("page");
  });
});
