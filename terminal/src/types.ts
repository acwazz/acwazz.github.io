export type PageNode = {
  kind: "page";
  name: string;
  path: string;
  title: string;
  description?: string;
  date?: string;
  tags?: string[];
  weight?: number;
  extra?: Record<string, any>;
  html: string;
};

export type DirNode = {
  kind: "dir";
  name: string;
  path: string;
  title: string;
  description?: string;
  weight?: number;
  html: string;
  children: Array<DirNode | PageNode>;
};

export type ContentNode = DirNode | PageNode;

export type Content = {
  generatedAt: string;
  root: DirNode;
  topics: Record<string, string[]>;
};

export type { SearchDoc } from "../../shared/content/search-keys";

export type SearchData = {
  index: object;
  docs: SearchDoc[];
};
