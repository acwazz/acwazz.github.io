import { createSignal, For, onCleanup, onMount, createEffect } from "solid-js";
import { content } from "./content";
import { search as searchContent } from "./search";
import {
  normalizePath,
  resolvePath,
  findNode,
  parentPath,
  classicUrl,
  hashFor,
  displayCwd,
} from "./fs";
import type { ContentNode, DirNode } from "./types";

type Block =
  | { id: number; kind: "line"; text: string; cls?: string }
  | { id: number; kind: "raw"; html: string }
  | { id: number; kind: "command"; cwd: string; text: string }
  | {
      id: number;
      kind: "page";
      path: string;
      title: string;
      description?: string;
      date?: string;
      tags?: string[];
      html: string;
    };

const COMMANDS = [
  "help",
  "ls",
  "ll",
  "cd",
  "cat",
  "pwd",
  "career",
  "tree",
  "search",
  "links",
  "github",
  "soundcloud",
  "spotify",
  "rss",
  "classic",
  "clear",
];

const LINKS = [
  { name: "github", url: "https://github.com/acwazz" },
  { name: "soundcloud", url: "https://soundcloud.com/emanuele-addis" },
  {
    name: "spotify",
    url: "https://open.spotify.com/intl-it/artist/32KsSdutnnbkiefiTeAeTT?si=At8nJehVSIah63-VW1-2lQ",
  },
  { name: "rss", url: "/classic/atom.xml" },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setMode(mode: "terminal" | "classic") {
  try {
    localStorage.setItem("ui-mode", mode);
  } catch {
    // storage blocked: switch still works for this page
  }
}

function applyTheme() {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem("theme-storage");
  } catch {
    stored = null;
  }
  const mode = stored || "auto";
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const dark = mode === "dark" || (mode === "auto" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("light", !dark);
}

function pathFromHash(): string {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw || raw === "/") return "/";
  return normalizePath(raw);
}

function commonPrefix(values: string[]): string {
  if (!values.length) return "";
  let prefix = values[0];
  for (const v of values.slice(1)) {
    let i = 0;
    while (i < prefix.length && i < v.length && prefix[i] === v[i]) i++;
    prefix = prefix.slice(0, i);
  }
  return prefix;
}

export function App() {
  const [cwd, setCwd] = createSignal("/");
  const [viewPath, setViewPath] = createSignal("/");
  const [blocks, setBlocks] = createSignal<Block[]>([]);
  const [input, setInput] = createSignal("");
  const [cursorPos, setCursorPos] = createSignal(0);
  const [cmdHistory, setCmdHistory] = createSignal<string[]>([]);
  const [histIndex, setHistIndex] = createSignal(-1);

  let nextId = 0;
  let inputEl: HTMLInputElement | undefined;
  let mirrorEl: HTMLSpanElement | undefined;
  let scrollEl: HTMLDivElement | undefined;

  function syncCursor() {
    if (!inputEl) return;
    setCursorPos(inputEl.selectionStart ?? input().length);
    if (mirrorEl) {
      mirrorEl.style.transform = `translateX(${-inputEl.scrollLeft}px)`;
    }
  }

  function setInputValue(value: string) {
    setInput(value);
    if (inputEl) inputEl.value = value;
    setCursorPos(value.length);
    queueMicrotask(() => {
      if (!inputEl) return;
      inputEl.setSelectionRange(value.length, value.length);
      syncCursor();
    });
  }

  const next = () => ++nextId;

  function ghostSuggestion(): string {
    const val = input();
    if (!val || cursorPos() !== val.length) return "";

    const spaceIdx = val.lastIndexOf(" ");
    if (spaceIdx === -1) {
      const match = COMMANDS.find((c) => c.startsWith(val) && c !== val);
      return match ? match.slice(val.length) : "";
    }

    const cmd = val.slice(0, val.indexOf(" "));
    if (!["ls", "ll", "cd", "cat", "tree"].includes(cmd)) return "";

    const token = val.slice(spaceIdx + 1);
    let dirPrefix = "";
    let argPrefix = token;
    let basePath = cwd();
    if (token.includes("/")) {
      const idx = token.lastIndexOf("/");
      dirPrefix = token.slice(0, idx + 1);
      argPrefix = token.slice(idx + 1);
      basePath = resolvePath(cwd(), token.slice(0, idx) || "/");
    }

    const node = findNode(content.root, basePath);
    if (!node || node.kind !== "dir") return "";

    let matches = node.children.filter((c) => c.name.startsWith(argPrefix));
    if (cmd === "cd") matches = matches.filter((c) => c.kind === "dir");
    if (!matches.length) return "";

    const full = (c: (typeof matches)[number]) =>
      dirPrefix + c.name + (c.kind === "dir" ? "/" : "");

    let candidate: string;
    if (matches.length === 1 || argPrefix === "") {
      candidate = full(matches[0]);
    } else {
      candidate = dirPrefix + commonPrefix(matches.map((c) => c.name + (c.kind === "dir" ? "/" : "")));
    }

    return candidate.startsWith(token) ? candidate.slice(token.length) : "";
  }

  function pushLine(text: string, cls?: string) {
    setBlocks((b) => [...b, { id: next(), kind: "line", text, cls }]);
  }

  function pushRaw(html: string) {
    setBlocks((b) => [...b, { id: next(), kind: "raw", html }]);
  }

  function onOutputClick(e: MouseEvent) {
    const target = (e.target as HTMLElement)?.closest("[data-set-cmd]");
    if (!target) return;
    e.preventDefault();
    setInputValue(target.getAttribute("data-set-cmd") ?? "");
    inputEl?.focus();
  }

  function pushPage(node: ContentNode) {
    setBlocks((b) => [
      ...b,
      {
        id: next(),
        kind: "page",
        path: node.path,
        title: node.title,
        description: node.description,
        date: node.kind === "page" ? node.date : undefined,
        tags: node.kind === "page" ? node.tags : undefined,
        html: node.html,
      },
    ]);
  }

  function pushBanner() {
    pushLine("Emanuele Addis — terminal", "term-banner");
    pushLine(
      "Type `help` for commands, `classic` for the classic website.",
      "term-muted",
    );
  }

  function pushTree(node: DirNode) {
    pushLine(node.path === "/" ? "/" : node.path, "term-muted");
    const walk = (children: DirNode["children"], prefix: string) => {
      children.forEach((child, i) => {
        const last = i === children.length - 1;
        pushLine(
          prefix + (last ? "└── " : "├── ") + child.name + (child.kind === "dir" ? "/" : ""),
        );
        if (child.kind === "dir") {
          walk(child.children, prefix + (last ? "    " : "│   "));
        }
      });
    };
    walk(node.children, "");
  }

  function showNode(node: ContentNode, updateHash: boolean) {
    pushPage(node);
    setViewPath(node.path);
    if (updateHash) {
      window.history.replaceState(null, "", hashFor(node.path));
    }
  }

  function run(cmd: string, arg: string) {
    switch (cmd) {
      case "help":
        pushLine("Available commands:", "term-bold");
        pushLine("  help           Show this help");
        pushLine("  ls, ll [path]  List entries in a directory");
        pushLine("  cd [path]      Change directory");
        pushLine("  cat <path>     Read a page");
        pushLine("  pwd            Show the current path");
        pushLine("  career         List all career items");
        pushLine("  tree [path]    Show the content tree");
        pushLine("  search <query> Search pages by title, tags, and content");
        pushLine("  links          List links");
        pushLine("  classic        Open the classic website");
        pushLine("  clear          Clear the screen");
        return;
      case "clear":
        setBlocks([]);
        return;
      case "pwd":
        pushLine(displayCwd(cwd()));
        return;
      case "ls":
      case "ll": {
        const target = arg ? resolvePath(cwd(), arg) : cwd();
        const node = findNode(content.root, target);
        if (!node) {
          pushLine(`ls: no such file or directory: ${arg || target}`, "term-error");
          return;
        }
        if (node.kind === "page") {
          pushLine(`${node.name}  —  ${node.title}`);
          return;
        }
        if (node.children.length === 0) {
          pushLine("(empty)", "term-muted");
          return;
        }
        for (const child of node.children) {
          const suffix = child.kind === "dir" ? "/" : "";
          pushLine(`${child.name}${suffix}  —  ${child.title}`);
        }
        return;
      }
      case "cd": {
        const target = arg ? resolvePath(cwd(), arg) : "/";
        const node = findNode(content.root, target);
        if (!node) {
          pushLine(`cd: no such directory: ${arg || target}`, "term-error");
          return;
        }
        if (node.kind !== "dir") {
          pushLine(`cd: not a directory: ${arg}`, "term-error");
          return;
        }
        setCwd(node.path);
        setViewPath(node.path);
        window.history.replaceState(null, "", hashFor(node.path));
        return;
      }
      case "career": {
        const exp = findNode(content.root, "/dev/experience");
        if (!exp || exp.kind !== "dir") {
          pushLine("career: experience section not found", "term-error");
          return;
        }
        const items = exp.children.filter((c) => c.kind === "page");
        if (!items.length) {
          pushLine("(no career items)", "term-muted");
          return;
        }
        pushLine("Career & Experience", "term-bold");
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.kind !== "page") continue;
          const extra = item.extra ?? {};
          const company = extra.company ?? item.description ?? "";
          const dates = extra.dates ?? "";
          const location = extra.location ?? "";
          const href = escapeHtml(hashFor(item.path));
          pushRaw(
            `${dates ? `<span class="term-muted">${escapeHtml(String(dates))}</span>  ` : ""}` +
              `<a class="term-link" href="${href}">${escapeHtml(item.title)}</a>` +
              `${company ? ` @ ${escapeHtml(String(company))}` : ""}`,
          );
          const meta: string[] = [];
          if (location) meta.push(String(location));
          if (item.tags && item.tags.length) {
            meta.push(item.tags.map((t) => "#" + t).join(" "));
          }
          if (meta.length) pushLine(`  ${meta.join(" · ")}`, "term-muted");
          const catCmd = escapeHtml(`cat ${item.path}`);
          pushRaw(
            `  <a class="term-link term-muted" href="#" data-set-cmd="${catCmd}">type: ${catCmd}</a>`,
          );
          pushLine("");
        }
        return;
      }
      case "tree": {
        const target = arg ? resolvePath(cwd(), arg) : cwd();
        const node = findNode(content.root, target);
        if (!node) {
          pushLine(`tree: no such directory: ${arg || target}`, "term-error");
          return;
        }
        if (node.kind === "page") {
          pushLine(node.name);
          return;
        }
        pushTree(node);
        return;
      }
      case "search": {
        if (!arg) {
          pushLine("search: missing query. Usage: search <query>", "term-error");
          return;
        }
        const results = searchContent(arg);
        if (!results.length) {
          pushLine(`no results for "${arg}"`, "term-muted");
          return;
        }
        pushLine(`Search results for "${arg}":`, "term-bold");
        for (const r of results) {
          const href = escapeHtml(hashFor(r.path));
          pushRaw(`<a class="term-link" href="${href}">${escapeHtml(r.title)}</a>`);
          if (r.description) pushLine(`  ${r.description}`, "term-muted");
        }
        return;
      }
      case "links":
        pushLine("Links:", "term-bold");
        for (const link of LINKS) {
          pushLine(`  ${link.name.padEnd(12)} ${link.url}`);
        }
        pushLine(
          "Run a name (e.g. `github`) to open it in a new page.",
          "term-muted",
        );
        return;
      case "github":
      case "soundcloud":
      case "spotify":
      case "rss": {
        const link = LINKS.find((l) => l.name === cmd);
        if (!link) return;
        const opened = window.open(link.url, "_blank", "noopener,noreferrer");
        if (opened) {
          pushLine(`opening ${link.url} in a new page…`, "term-muted");
        } else {
          pushLine(`popup blocked — open ${link.url}`, "term-error");
        }
        return;
      }
      case "cat": {
        if (!arg) {
          pushLine("cat: missing path. Usage: cat <path>", "term-error");
          return;
        }
        const target = resolvePath(cwd(), arg);
        const node = findNode(content.root, target);
        if (!node) {
          pushLine(`cat: no such file: ${arg}`, "term-error");
          return;
        }
        showNode(node, true);
        if (node.kind === "dir" && node.children.length > 0) {
          pushLine(
            `${node.children.length} entries — use \`ls\` to list.`,
            "term-muted",
          );
        }
        return;
      }
      case "classic":
        setMode("classic");
        window.location.href = classicUrl(viewPath());
        return;
      default:
        pushLine(`command not found: ${cmd}. Type \`help\`.`, "term-error");
    }
  }

  function execute(raw: string) {
    setInputValue("");
    setHistIndex(-1);
    setBlocks((b) => [...b, { id: next(), kind: "command", cwd: cwd(), text: raw }]);
    const line = raw.trim();
    if (!line) return;
    setCmdHistory((h) => [...h, line]);
    const [cmd, ...rest] = line.split(/\s+/);
    run(cmd, rest.join(" "));
  }

  function submit(e: Event) {
    e.preventDefault();
    execute(input());
  }

  function complete() {
    const val = input();
    const parts = val.split(/\s+/);
    if (parts.length <= 1) {
      const prefix = parts[0] || "";
      const matches = COMMANDS.filter((c) => c.startsWith(prefix));
      if (matches.length === 1) {
        setInputValue(matches[0] + " ");
      } else if (matches.length > 1) {
        pushLine(matches.join("  "), "term-muted");
      }
      return;
    }
    const cmd = parts[0];
    if (!["ls", "ll", "cd", "cat", "tree"].includes(cmd)) return;
    const arg = parts.slice(1).join(" ");
    let basePath: string;
    let prefix: string;
    let dirPrefix = "";
    if (arg.includes("/")) {
      const idx = arg.lastIndexOf("/");
      dirPrefix = arg.slice(0, idx + 1);
      prefix = arg.slice(idx + 1);
      basePath = resolvePath(cwd(), arg.slice(0, idx) || "/");
    } else {
      basePath = cwd();
      prefix = arg;
    }
    const node = findNode(content.root, basePath);
    if (!node || node.kind !== "dir") return;
    const matches = node.children.filter((c) => c.name.startsWith(prefix));
    if (matches.length === 1) {
      const m = matches[0];
      setInputValue(`${cmd} ${dirPrefix}${m.name}${m.kind === "dir" ? "/" : ""}`);
    } else if (matches.length > 1) {
      pushLine(
        matches.map((m) => m.name + (m.kind === "dir" ? "/" : "")).join("  "),
        "term-muted",
      );
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const h = cmdHistory();
      if (!h.length) return;
      const idx = histIndex() === -1 ? h.length - 1 : Math.max(0, histIndex() - 1);
      setHistIndex(idx);
      setInputValue(h[idx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const h = cmdHistory();
      if (histIndex() === -1) return;
      const idx = histIndex() + 1;
      if (idx >= h.length) {
        setHistIndex(-1);
        setInputValue("");
      } else {
        setHistIndex(idx);
        setInputValue(h[idx]);
      }
    } else if (e.key === "ArrowRight") {
      const ghost = ghostSuggestion();
      if (ghost && cursorPos() === input().length) {
        e.preventDefault();
        setInputValue(input() + ghost);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setBlocks([]);
      setInputValue("");
    }
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    try {
      localStorage.setItem("theme-storage", isDark ? "light" : "dark");
    } catch {
      // ignore
    }
    applyTheme();
  }

  onMount(() => {
    if (document.documentElement.dataset.uiMode === "classic") {
      return;
    }
    const initial = pathFromHash();
    pushBanner();
    if (initial === "/") {
      setViewPath("/");
      setBlocks((b) => [...b, { id: next(), kind: "command", cwd: "/", text: "ls" }]);
      run("ls", "");
    } else {
      const node = findNode(content.root, initial);
      if (!node) {
        pushLine(`no such page: ${initial}`, "term-error");
      } else {
        const cmd = node.kind === "dir" ? "cd" : "cat";
        setBlocks((b) => [
          ...b,
          { id: next(), kind: "command", cwd: "/", text: `${cmd} ${node.path}` },
        ]);
        run(cmd, node.path);
      }
    }

    const onHashChange = () => {
      const p = pathFromHash();
      if (p === viewPath()) return;
      const node = findNode(content.root, p);
      if (!node) {
        pushLine(`no such page: ${p}`, "term-error");
        return;
      }
      setBlocks((b) => [
        ...b,
        { id: next(), kind: "command", cwd: cwd(), text: `cat ${node.path}` },
      ]);
      if (node.kind === "dir") setCwd(node.path);
      else setCwd(parentPath(node.path));
      pushPage(node);
      setViewPath(node.path);
    };
    window.addEventListener("hashchange", onHashChange);
    onCleanup(() => window.removeEventListener("hashchange", onHashChange));

    inputEl?.focus();
  });

  let initialScroll = true;

  createEffect(() => {
    blocks();
    cwd();
    requestAnimationFrame(() => {
      if (!scrollEl) return;
      if (initialScroll) {
        initialScroll = false;
        scrollEl.scrollTop = 0;
        return;
      }
      scrollEl.scrollTop = scrollEl.scrollHeight;
    });
  });

  return (
    <>
      <div class="term-bar">
        <div class="term-bar-group">
          <a
            class="term-bar-btn term-brand"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              execute("cd /");
            }}
          >
            Emanuele Addis
          </a>
          <For each={LINKS}>
            {(link) => (
              <a
                class="term-bar-btn"
                href={link.url}
                target="_blank"
                rel="me noopener noreferrer"
              >
                {link.name}
              </a>
            )}
          </For>
        </div>
        <div class="term-bar-group">
          <a
            class="term-bar-btn"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              execute("cd /");
            }}
          >
            &lt;home&gt;
          </a>
          <a
            class="term-bar-btn"
            href="#/dev"
            onClick={(e) => {
              e.preventDefault();
              execute("cd dev");
            }}
          >
            &lt;dev&gt;
          </a>
          <button
            class="term-bar-btn"
            type="button"
            title="Search"
            onClick={() => {
              setInputValue("search ");
              inputEl?.focus();
            }}
          >
            search
          </button>
          <button class="term-bar-btn" type="button" onClick={toggleTheme}>
            theme
          </button>
        </div>
      </div>

      <div class="term-about">
        <div class="term-page-title">{content.root.title}</div>
        <div class="term-md" innerHTML={content.root.html} />
      </div>
      <div
        class="terminal"
        onClick={(e) => {
          if (!window.getSelection()?.toString() && e.target !== inputEl) {
            inputEl?.focus();
          }
        }}
      >
        <div class="term-scroll" ref={(el) => (scrollEl = el)}>
        <div class="term-output" aria-live="polite" onClick={onOutputClick}>
          <For each={blocks()}>
            {(b) =>
              b.kind === "line" ? (
                <div class={`term-line ${b.cls ?? ""}`}>{b.text}</div>
              ) : b.kind === "raw" ? (
                <div class="term-line term-raw" innerHTML={b.html} />
              ) : b.kind === "command" ? (
                <div class="term-line term-command">
                  <span class="term-prompt-user">visitor@emanueleaddis.it</span>
                  <span class="term-prompt-sep">:</span>
                  <span class="term-prompt-path">{displayCwd(b.cwd)}</span>
                  <span class="term-prompt-sym">$</span>{" "}
                  <span>{b.text}</span>
                </div>
              ) : (
                <div class="term-page">
                  <div class="term-page-title">{b.title}</div>
                  {(b.description || b.date || (b.tags && b.tags.length > 0)) && (
                    <div class="term-page-meta">
                      {[b.date, b.description].filter(Boolean).join(" — ")}
                      {b.tags && b.tags.length > 0
                        ? `  ${b.tags.map((t) => "#" + t).join(" ")}`
                        : ""}
                    </div>
                  )}
                  <div class="term-md" innerHTML={b.html} />
                </div>
              )
            }
          </For>
        </div>

        <form class="term-prompt" onSubmit={submit}>
        <span class="term-prompt-user">visitor@emanueleaddis.it</span>
        <span class="term-prompt-sep">:</span>
        <span class="term-prompt-path">{displayCwd(cwd())}</span>
        <span class="term-prompt-sym">$</span>
        <span class="term-input-wrap">
          <span
            class="term-input-render"
            aria-hidden="true"
            ref={(el) => (mirrorEl = el)}
          >
            {(() => {
              const val = input();
              const pos = cursorPos();
              const ghost = ghostSuggestion();
              if (ghost && pos === val.length) {
                return (
                  <>
                    {val}
                    <span class="term-block-cursor">{ghost[0]}</span>
                    {ghost.length > 1 && (
                      <span class="term-ghost">{ghost.slice(1)}</span>
                    )}
                  </>
                );
              }
              return (
                <>
                  {val.slice(0, pos)}
                  <span class="term-block-cursor">{val[pos] ?? " "}</span>
                  {val.slice(pos + 1)}
                </>
              );
            })()}
          </span>
          <input
            class="term-input"
            ref={(el) => (inputEl = el)}
            onInput={(e) => {
              setInput(e.currentTarget.value);
              syncCursor();
            }}
            onSelect={syncCursor}
            onKeyUp={syncCursor}
            onClick={syncCursor}
            onKeyDown={onKeyDown}
            aria-label="Terminal command"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
          />
        </span>
        </form>
      </div>

      <div class="term-hint">
        use <kbd class="term-kbd">Tab ⇥</kbd> to autocomplete command · use{" "}
        <kbd class="term-kbd">Ctrl+L</kbd> to clear the terminal
      </div>
      </div>
      <a
        class="term-switch"
        href={classicUrl(viewPath())}
        onClick={() => setMode("classic")}
      >
        [&gt;_ classic]
      </a>
    </>
  );
}
