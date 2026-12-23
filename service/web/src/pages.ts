// The documentation's page: drawn and wired (sections, copy buttons, tabs, search). Shown by the website (site.ts)
// and by a server's own web app (app.ts).
import { type DocCtx, docHtml, docIndex, docTitle } from "./docs.ts";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The documentation: #/docs/<page>[/<section>]. */
let docSpy: IntersectionObserver | null = null;
let docClickWired = false;
export function docPage(app: HTMLElement, slug: string, sec: string, ctx: DocCtx) {
  app.innerHTML = docHtml(slug, ctx);
  document.title = `${docTitle(slug)} — CoDesignFlo docs`;
  const goSec = (id: string, smooth = true) => {
    document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    window.history.replaceState(null, "", `#/docs/${slug}${id ? `/${id}` : ""}`);
  };
  if (sec) requestAnimationFrame(() => goSec(sec, false));
  else window.scrollTo(0, 0);
  // Section links ("On this page", heading anchors): scroll, and keep the address shareable.
  for (const a of app.querySelectorAll<HTMLAnchorElement>("[data-doc-sec]"))
    a.onclick = (e) => {
      e.preventDefault();
      goSec(a.dataset.docSec!);
    };
  // Copy buttons on code blocks.
  for (const b of app.querySelectorAll<HTMLButtonElement>("[data-copy]"))
    b.onclick = async () => {
      const text = b.closest(".dx-code")?.querySelector("code")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = "Copied";
      } catch {
        b.textContent = "Select and copy";
      }
      setTimeout(() => (b.textContent = "Copy"), 1500);
    };
  // Tabs (one panel per coding agent).
  for (const t of app.querySelectorAll<HTMLButtonElement>("[data-tab]"))
    t.onclick = () => {
      for (const o of app.querySelectorAll<HTMLButtonElement>("[data-tab]")) o.classList.toggle("on", o === t);
      for (const p of app.querySelectorAll<HTMLElement>("[data-panel]")) p.hidden = p.dataset.panel !== t.dataset.tab;
    };
  // The sidebar on small screens.
  const side = app.querySelector<HTMLElement>("[data-dx-side]");
  const menu = app.querySelector<HTMLButtonElement>("[data-dx-menu]");
  if (menu && side) menu.onclick = () => side.classList.toggle("open");
  // "On this page" follows the reader.
  docSpy?.disconnect();
  const toc = [...app.querySelectorAll<HTMLAnchorElement>(".dx-toc [data-doc-sec]")];
  if (toc.length && "IntersectionObserver" in window) {
    docSpy = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) for (const a of toc) a.classList.toggle("on", a.dataset.docSec === top.target.id);
      },
      { rootMargin: "-72px 0px -70% 0px" },
    );
    for (const h of app.querySelectorAll(".dx-content h2[id]")) docSpy.observe(h);
  }
  // Search: pages and their sections.
  const input = app.querySelector<HTMLInputElement>("[data-dx-search]");
  const out = app.querySelector<HTMLElement>("[data-dx-results]");
  if (input && out) {
    const index = docIndex(ctx);
    const render = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) return void (out.hidden = true);
      const words = q.split(/\s+/);
      const hits = index
        .map((e) => {
          const hay = `${e.title} ${e.where} ${e.text}`.toLowerCase();
          if (!words.every((w) => hay.includes(w))) return null;
          return { e, score: (e.title.toLowerCase().includes(q) ? 0 : 1) + (e.sec ? 0.5 : 0) };
        })
        .filter((h): h is NonNullable<typeof h> => !!h)
        .sort((a, b) => a.score - b.score)
        .slice(0, 8);
      out.innerHTML = hits.length
        ? hits.map(({ e }) => `<a href="#/docs/${e.slug}${e.sec ? `/${e.sec}` : ""}"><b>${esc(e.title)}</b><span>${esc(e.where)}</span></a>`).join("")
        : `<p>No results for “${esc(input.value)}”</p>`;
      out.hidden = false;
    };
    input.oninput = render;
    input.onfocus = render;
    input.onkeydown = (e) => {
      if (e.key === "Escape") {
        input.value = "";
        out.hidden = true;
      }
      if (e.key === "Enter") out.querySelector<HTMLAnchorElement>("a")?.click();
    };
    if (!docClickWired) {
      docClickWired = true;
      document.addEventListener("click", (e) => {
        const r = app.querySelector<HTMLElement>("[data-dx-results]");
        if (r && !(e.target as HTMLElement).closest(".dx-search")) r.hidden = true;
      });
    }
  }
}
