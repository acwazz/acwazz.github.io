import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildContentModel } from "../src/common/build";

const repoRoot = resolve(import.meta.dir, "..");
const contentDir = resolve(repoRoot, "src/content");
const contentOut = resolve(repoRoot, "src/terminal/content.generated.json");
const searchOut = resolve(repoRoot, "src/terminal/search.generated.json");

const model = await buildContentModel(contentDir);

await writeFile(
  contentOut,
  JSON.stringify({ generatedAt: model.generatedAt, root: model.root, topics: model.topics }, null, 2),
);
await writeFile(
  searchOut,
  JSON.stringify({ index: model.searchIndex, docs: model.searchDocs }, null, 2),
);

console.log(`Built terminal content → ${contentOut}`);
console.log(`Built search index → ${searchOut}`);
