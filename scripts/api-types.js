/* Generates the API's TypeScript types from the backend's OpenAPI document (AUD-174).

     npm run api:types                    copy School-Backend/docs/openapi.json (the sibling
                                          checkout, or --from <path> / API_SPEC=<path>) into
                                          src/common/api/generated/openapi.json, then write
                                          src/common/api/generated/schema.ts from it
     npm run api:types -- --check         fail when schema.ts is not what the committed copy of
                                          the document gives (CI)

   Sync: after a backend change to a route's request or response schema, run `npm run
   docs:openapi` in School-Backend, then `npm run api:types` here, and commit both. Module API
   files give the generated types friendly names (src/common/api/contract.ts has the helpers).

   The output follows openapi-typescript's shape (`paths`, `components`) for the subset of JSON
   Schema the backend emits (zod's toJSONSchema). It is generated here, without dependencies,
   because openapi-typescript needs TypeScript 5's compiler API and the app is on TypeScript 7. */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "src/common/api/generated");
const specCopy = path.join(outDir, "openapi.json");
const typesFile = path.join(outDir, "schema.ts");

const args = process.argv.slice(2);
const check = args.includes("--check");
const fromArg = args.includes("--from") ? args[args.indexOf("--from") + 1] : process.env.API_SPEC;

/* ---- the document ---- */

if (!check) {
  const source = path.resolve(fromArg ?? path.join(root, "../School-Backend/docs/openapi.json"));
  if (fs.existsSync(source)) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(source, specCopy);
    console.log(`Copied ${path.relative(root, source)} to ${path.relative(root, specCopy)}`);
  } else if (fromArg) {
    console.error(`No OpenAPI document at ${source}`);
    process.exit(1);
  } else {
    console.log(`No backend checkout at ${source}: using the committed copy`);
  }
}
const spec = JSON.parse(fs.readFileSync(specCopy, "utf8"));

/* ---- JSON Schema -> TypeScript ---- */

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const key = name => (IDENTIFIER.test(name) ? name : JSON.stringify(name));
const pad = depth => "  ".repeat(depth);
const comment = (text, depth) =>
  text
    ? `${pad(depth)}/** ${String(text)
        .replace(/\*\//g, "*\\/")
        .replace(/\s*\n\s*/g, " ")} */\n`
    : "";
const union = parts => {
  const unique = [...new Set(parts)];
  if (unique.includes("unknown")) return "unknown";
  return unique.length === 1
    ? unique[0]
    : unique.map(p => (/[&|]/.test(p) && !p.startsWith("(") ? `(${p})` : p)).join(" | ");
};
const literal = value => JSON.stringify(value);

const refType = ref => {
  const match = /^#\/components\/(schemas|responses)\/(.+)$/.exec(ref);
  if (!match) return "unknown";
  return `components[${literal(match[1])}][${literal(match[2])}]`;
};

const typeOf = (schema, depth) => {
  if (schema === true || schema === undefined || schema === null) return "unknown";
  if (schema === false) return "never";
  if (schema.$ref) return refType(schema.$ref);
  if ("const" in schema) return literal(schema.const);
  if (schema.enum) return union(schema.enum.map(literal));
  if (schema.anyOf || schema.oneOf) return union((schema.anyOf ?? schema.oneOf).map(s => typeOf(s, depth)));
  if (schema.allOf) {
    const parts = schema.allOf.map(s => typeOf(s, depth)).filter(p => p !== "unknown");
    return parts.length ? parts.map(p => (p.includes("|") ? `(${p})` : p)).join(" & ") : "unknown";
  }
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  if (!types.length) {
    if (schema.properties || schema.additionalProperties) return objectType(schema, depth);
    if (schema.items) return arrayType(schema, depth);
    return "unknown";
  }
  return union(
    types.map(type => {
      switch (type) {
        case "string":
          return "string";
        case "number":
        case "integer":
          return "number";
        case "boolean":
          return "boolean";
        case "null":
          return "null";
        case "array":
          return arrayType(schema, depth);
        case "object":
          return objectType(schema, depth);
        default:
          return "unknown";
      }
    })
  );
};

const arrayType = (schema, depth) => {
  if (schema.prefixItems) {
    const items = schema.prefixItems.map(s => typeOf(s, depth));
    return `[${items.join(", ")}]`;
  }
  const item = typeOf(schema.items, depth);
  return /[|&\s]/.test(item) && !item.startsWith("{") ? `(${item})[]` : `${item}[]`;
};

const objectType = (schema, depth) => {
  const properties = Object.entries(schema.properties ?? {});
  const required = new Set(schema.required ?? []);
  const extra = schema.additionalProperties;
  const lines = properties.map(
    ([name, property]) =>
      `${comment(property?.description, depth + 1)}${pad(depth + 1)}${key(name)}${required.has(name) ? "" : "?"}: ${typeOf(property, depth + 1)};`
  );
  const record =
    extra && extra !== false ? `{ [key: string]: ${typeOf(extra === true ? {} : extra, depth + 1)} }` : null;
  if (!lines.length) return record ?? "{ [key: string]: unknown }";
  const shape = `{\n${lines.join("\n")}\n${pad(depth)}}`;
  return record ? `${shape} & ${record}` : shape;
};

/* ---- paths ---- */

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

const parametersType = (parameters, depth) => {
  const groups = { query: [], header: [], path: [], cookie: [] };
  for (const parameter of parameters ?? []) groups[parameter.in]?.push(parameter);
  const lines = Object.entries(groups).flatMap(([where, list]) => {
    if (!list.length) return where === "query" || where === "path" ? [`${pad(depth + 1)}${where}?: never;`] : [];
    const optional = list.every(p => !p.required) ? "?" : "";
    const fields = list.map(
      p =>
        `${comment(p.description, depth + 2)}${pad(depth + 2)}${key(p.name)}${p.required ? "" : "?"}: ${typeOf(p.schema, depth + 2)};`
    );
    return `${pad(depth + 1)}${where}${optional}: {\n${fields.join("\n")}\n${pad(depth + 1)}};`;
  });
  return `{\n${lines.join("\n")}\n${pad(depth)}}`;
};

const contentType = (content, depth) => {
  const lines = Object.entries(content ?? {}).map(
    ([media, { schema }]) => `${pad(depth + 1)}${literal(media)}: ${typeOf(schema, depth + 1)};`
  );
  return lines.length ? `{\n${lines.join("\n")}\n${pad(depth)}}` : "never";
};

const resolveResponse = response => {
  if (!response?.$ref) return response;
  const name = response.$ref.split("/").pop();
  return spec.components?.responses?.[name] ?? {};
};

const operationType = (operation, depth) => {
  const lines = [`${pad(depth + 1)}parameters: ${parametersType(operation.parameters, depth + 1)};`];
  if (operation.requestBody) {
    const optional = operation.requestBody.required ? "" : "?";
    lines.push(
      `${pad(depth + 1)}requestBody${optional}: {\n${pad(depth + 2)}content: ${contentType(operation.requestBody.content, depth + 2)};\n${pad(depth + 1)}};`
    );
  } else {
    lines.push(`${pad(depth + 1)}requestBody?: never;`);
  }
  /* The success answers; every error answer is components["schemas"]["Error"] */
  const responses = Object.entries(operation.responses ?? {})
    .filter(([code]) => code.startsWith("2"))
    .map(([code, raw]) => {
      const response = resolveResponse(raw);
      const body = response.content ? `content: ${contentType(response.content, depth + 3)};` : "content?: never;";
      return `${comment(response.description, depth + 2)}${pad(depth + 2)}${code}: {\n${pad(depth + 3)}${body}\n${pad(depth + 2)}};`;
    });
  lines.push(`${pad(depth + 1)}responses: {\n${responses.join("\n")}\n${pad(depth + 1)}};`);
  const doc = [operation.summary, operation["x-permission"] && `Permission ${operation["x-permission"].key}`]
    .filter(Boolean)
    .join(". ");
  return { doc, body: `{\n${lines.join("\n")}\n${pad(depth)}}` };
};

const out = [
  "/* Generated by `npm run api:types` from src/common/api/generated/openapi.json (the backend's",
  "   docs/openapi.json). Do not edit by hand. Friendly names: src/common/api/contract.ts. */",
  "/* oxlint-disable */",
  "",
  "export interface paths {"
];
for (const [route, item] of Object.entries(spec.paths ?? {})) {
  out.push(`  ${literal(route)}: {`);
  for (const method of METHODS) {
    if (!item[method]) continue;
    const { doc, body } = operationType(item[method], 2);
    out.push(`${comment(doc, 2)}    ${method}: ${body};`);
  }
  out.push("  };");
}
out.push("}", "", "export interface components {", "  schemas: {");
for (const [name, schema] of Object.entries(spec.components?.schemas ?? {})) {
  out.push(`${comment(schema.description, 2)}    ${key(name)}: ${typeOf(schema, 2)};`);
}
out.push("  };", "}", "");
const generated = out.join("\n");

if (check) {
  const current = fs.existsSync(typesFile) ? fs.readFileSync(typesFile, "utf8") : "";
  if (current !== generated) {
    console.error(
      "src/common/api/generated/schema.ts is out of date with generated/openapi.json: run npm run api:types and commit it"
    );
    process.exit(1);
  }
  console.log("API types are up to date");
} else {
  fs.writeFileSync(typesFile, generated);
  console.log(`Wrote ${path.relative(root, typesFile)} (${Object.keys(spec.paths ?? {}).length} paths)`);
}
