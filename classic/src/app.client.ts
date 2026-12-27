// Small vanilla client script: theme toggle, experience filter, code-copy buttons,
// and a Fuse.js-powered search modal. No framework needed for this much interactivity.
import Fuse from "fuse.js";
import { SEARCH_KEYS } from "../../shared/src/search-keys";
import searchData from "./search-data.generated.json";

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

document.getElementById("theme-button")?.addEventListener("click", () => {
  const isDark = document.documentElement.classList.contains("dark");
  try {
    localStorage.setItem("theme-storage", isDark ? "light" : "dark");
  } catch {
    // storage blocked: toggle still works for this page load
  }
  applyTheme();
});
applyTheme();

// Experience timeline filter
const filterInput = document.getElementById("timeline-filter") as HTMLInputElement | null;
if (filterInput) {
  filterInput.addEventListener("input", () => {
    const query = filterInput.value.trim().toLowerCase();
    document.querySelectorAll<HTMLElement>(".timeline-card").forEach((card) => {
      const haystack = card.dataset.search ?? "";
      card.style.display = !query || haystack.includes(query) ? "" : "none";
    });
  });
}

// Copy button on code blocks
document.querySelectorAll<HTMLElement>(".term-codeblock pre").forEach((pre) => {
  const button = document.createElement("button");
  button.className = "code-copy";
  button.type = "button";
  button.textContent = "copy";
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent ?? "");
      button.textContent = "copied!";
    } catch {
      button.textContent = "failed";
    }
    setTimeout(() => (button.textContent = "copy"), 1500);
  });
  pre.style.position = "relative";
  pre.appendChild(button);
});

// Search modal
const modal = document.getElementById("search-modal");
const input = document.getElementById("search-input") as HTMLInputElement | null;
const results = document.getElementById("search-results");
const fuse = new Fuse(searchData.docs, { keys: SEARCH_KEYS }, Fuse.parseIndex(searchData.index as any));

function openSearch() {
  modal?.removeAttribute("hidden");
  input?.focus();
}
function closeSearch() {
  modal?.setAttribute("hidden", "");
  if (input) input.value = "";
  if (results) results.innerHTML = "";
}

document.getElementById("search-button")?.addEventListener("click", openSearch);
modal?.addEventListener("click", (e) => {
  if (e.target === modal) closeSearch();
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    openSearch();
  } else if (e.key === "Escape") {
    closeSearch();
  }
});

input?.addEventListener("input", () => {
  const query = input.value.trim();
  if (!results) return;
  if (!query) {
    results.innerHTML = "";
    return;
  }
  const hits = fuse.search(query).slice(0, 10);
  results.innerHTML = hits
    .map(({ item }) => {
      const href = `/classic${item.path}/`;
      return `<a class="search-result" href="${href}"><strong>${item.title}</strong>${item.description ? `<span>${item.description}</span>` : ""}</a>`;
    })
    .join("") || "<p class=\"search-empty\">No results</p>";
});
