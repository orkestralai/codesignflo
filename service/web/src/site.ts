// codesignflo.com: the landing page, the docs, the comparison and the legal pages. It hosts no projects and signs
// nobody in: teams run their own CoDesignFlo server, whose web app is app.ts. Every page is written out at build time
// (build.mjs) and readable without JavaScript; this draws the same pages when moving between them, and adds the docs'
// search, the cookie settings and the chat.
import { FIRST_PROMPT } from "./agents.ts";
import { COMPARE_TITLE, compareHtml } from "./compare.ts";
import { countPage, initConsent } from "./consent.ts";
import { DOC_SLUGS, EXAMPLE_SERVER } from "./docs.ts";
import { landingHtml } from "./landing.ts";
import { LEGAL_PAGES, LEGAL_TITLES, type LegalPage, legalHtml } from "./legal.ts";
import { docPage } from "./pages.ts";

const app = document.getElementById("app")!;

/**
 * In-page links (data-scroll) scroll to their section, without touching the address (the site routes on it).
 * From another page (the footer on a legal page), they open the landing page first.
 */
let pendingScroll = "";
function wireScroll() {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  for (const a of app.querySelectorAll<HTMLAnchorElement>("[data-scroll]"))
    a.onclick = (e) => {
      e.preventDefault();
      const id = a.dataset.scroll!;
      if (document.getElementById(id)) return go(id);
      pendingScroll = id;
      location.hash = "#/";
    };
  if (pendingScroll) {
    const id = pendingScroll;
    pendingScroll = "";
    requestAnimationFrame(() => go(id));
  }
}

function show(html: string, title: string) {
  app.innerHTML = html;
  document.title = title;
  window.scrollTo(0, 0);
}

function route() {
  // The "not found" page (served with status 404 for an unknown address): it stays as written, with its links.
  if (!location.hash && document.querySelector("#app > .lp-404")) return;
  const [, page = "", doc, sec] = location.hash.split("/");
  if (page === "docs") docPage(app, doc && DOC_SLUGS.includes(doc) ? doc : "overview", sec ?? "", { mcpUrl: `${EXAMPLE_SERVER}/mcp` });
  else if (page === "compare") show(compareHtml(), `${COMPARE_TITLE} — CoDesignFlo`);
  else if (LEGAL_PAGES.includes(page as LegalPage)) show(legalHtml(page as LegalPage), `${LEGAL_TITLES[page as LegalPage]} — CoDesignFlo`);
  // Links into the app that used to be here (#/signin, #/p/…, #/billing): there's nothing to sign in to any more.
  else if (page) return location.replace("#/docs/self-hosting");
  else show(landingHtml({ firstPrompt: FIRST_PROMPT }), "CoDesignFlo — your app in Figma, your designs in code");
  wireScroll();
  countPage(page ? "public" : "landing");
}

// /privacy, /docs/<page>…: the addresses search engines know; shown as #/privacy, #/docs/<page>.
{
  const path = location.pathname.replace(/^\/|\/$/g, "").replace(/\.html$/, "");
  const known = path === "compare" || LEGAL_PAGES.includes(path as LegalPage) || /^docs(\/[a-z0-9-]+)?$/.test(path);
  if (!location.hash && known) window.history.replaceState(null, "", `/#/${path}${location.search}`);
}
window.addEventListener("hashchange", route);
initConsent();
route();
