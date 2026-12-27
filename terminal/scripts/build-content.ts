import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildContentModel } from "../../shared/src/build";

const contentDir = resolve(import.meta.dir, "../../shared/src/content");
const contentOut = resolve(import.meta.dir, "../src/content.generated.json");
const searchOut = resolve(import.meta.dir, "../src/search.generated.json");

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
