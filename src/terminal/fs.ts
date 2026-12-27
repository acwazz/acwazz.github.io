import type { ContentNode, DirNode } from "./types";

export function normalizePath(input: string): string {
  const parts: string[] = [];
  for (const seg of input.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      parts.pop();
      continue;
    }
    parts.push(seg);
  }
  return "/" + parts.join("/");
}

export function resolvePath(cwd: string, arg: string): string {
  if (!arg) return normalizePath(cwd);
  if (arg.startsWith("/")) return normalizePath(arg);
  return normalizePath(cwd + "/" + arg);
}

export function findNode(root: DirNode, path: string): ContentNode | undefined {
  const norm = normalizePath(path);
  if (norm === "/") return root;
  let node: ContentNode = root;
  for (const seg of norm.slice(1).split("/")) {
    if (node.kind !== "dir") return undefined;
    const next = node.children.find((c) => c.name === seg);
    if (!next) return undefined;
    node = next;
  }
  return node;
}

export function parentPath(path: string): string {
  const norm = normalizePath(path);
  if (norm === "/") return "/";
  const parts = norm.slice(1).split("/");
  parts.pop();
  return parts.length ? "/" + parts.join("/") : "/";
}

export function classicUrl(path: string): string {
  const norm = normalizePath(path);
  return norm === "/" ? "/classic/" : `/classic${norm}/`;
}

export function hashFor(path: string): string {
  const norm = normalizePath(path);
  return norm === "/" ? "#/" : `#${norm}`;
}

export function displayCwd(cwd: string): string {
  return cwd === "/" ? "~" : `~${cwd}`;
}
