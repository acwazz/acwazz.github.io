// Fuse.js key config shared between the build-time indexer and the client-side
// searcher — kept dependency-free so it's safe to import from browser bundles.
export const SEARCH_KEYS = [
  { name: "title", weight: 10 },
  { name: "description", weight: 5 },
  { name: "tags", weight: 3 },
  { name: "body", weight: 1 },
];

export type SearchDoc = {
  path: string;
  title: string;
  description?: string;
  tags: string[];
  body: string;
};
