// Copies the backend's shared types into src/lib/types.ts (this app also lives in its own repo).
import { readFileSync, writeFileSync } from "node:fs";
const from = (f) => readFileSync(new URL(`../../../packages/shared-types/src/${f}`, import.meta.url), "utf8");
const head = `// Copied from the backend's packages/shared-types (tradefuel monorepo) so this app builds on its own.
// Don't edit here: run \`pnpm types:sync\` in this folder after changing the backend's types.

`;
const index = from("index.ts").split("\n").filter((l) => !l.startsWith("export * from")).join("\n");
writeFileSync(new URL("../src/lib/types.ts", import.meta.url), `${head}${index.trimEnd()}\n\n${from("crm.ts")}`);
