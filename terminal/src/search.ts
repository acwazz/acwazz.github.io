import Fuse from "fuse.js";
import searchData from "./search.generated.json";
import type { SearchData, SearchDoc } from "./types";
import { SEARCH_KEYS } from "../../shared/src/search-keys";

const data = searchData as unknown as SearchData;
const index = Fuse.parseIndex<SearchDoc>(data.index);
const fuse = new Fuse<SearchDoc>(data.docs, { keys: SEARCH_KEYS }, index);

export type SearchResult = { path: string; title: string; description?: string };

export function search(query: string): SearchResult[] {
  if (!query.trim()) return [];
  return fuse
    .search(query)
    .slice(0, 10)
    .map(({ item }) => ({ path: item.path, title: item.title, description: item.description }));
}
