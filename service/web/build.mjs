// Builds the two web apps, each an index.html and an app.js: codesignflo.com (site.ts, every page also written out as
// HTML) and the one a CoDesignFlo server serves (app.ts, which reads /config.json from the server).
// Run directly: the website, into web/dist.
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
/** The web app of a CoDesignFlo server. */
export const buildApp = (out = here("dist")) => bundle("src/app.ts", out);

/** codesignflo.com. */
export async function buildSite(out = here("dist")) {
  await bundle("src/site.ts", out);
  await prerender(out);
  return out;
}

async function bundle(entry, out) {
  mkdirSync(out, { recursive: true });
  await esbuild.build({
    entryPoints: [here(entry)],
    bundle: true,
    format: "esm",
    target: "es2022",
    minify: true,
    sourcemap: false,
    outfile: `${out}/app.js`,
    logLevel: "warning",
  });
  copyFileSync(here("index.html"), `${out}/index.html`);
  // Icons, the social share image, robots.txt: served as they are (the sitemap is written by prerender).
  cpSync(here("public"), out, { recursive: true });
  return out;
}

/**
 * CoDesignFlo's site, readable without JavaScript (search engines, AI crawlers): the landing page written into index.html, and the
 * comparison, each legal page and each docs page into their own files, served at /compare, /privacy, /docs/<page>…
 * The app draws over them when it starts. Also written here, from the same sources so they never go stale: the
 * sitemap, /llms.txt and /llms-full.txt (the site and docs as plain text, for AI tools), and the FAQ as structured
 * data.
 */
async function prerender(out) {
  const tmp = `${out}/.prerender.mjs`;
  await esbuild.build({
    stdin: {
      contents: `export { landingHtml } from "./src/landing.ts"; export { legalHtml, LEGAL_PAGES, LEGAL_TITLES } from "./src/legal.ts"; export { compareHtml, COMPARE_TITLE } from "./src/compare.ts"; export { FIRST_PROMPT } from "./src/agents.ts"; export { docHtml, docPages, EXAMPLE_SERVER } from "./src/docs.ts"; export { page as legalSection, siteHeaderHtml, footerHtml } from "./src/legal.ts";`,
      resolveDir: here("."),
      loader: "ts",
    },
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: tmp,
    logLevel: "warning",
  });
  const m = await import(pathToFileURL(tmp).href);
  rmSync(tmp);
  const shell = readFileSync(here("index.html"), "utf8");
  const site = "https://codesignflo.com";
  // The site offers no hosted service: the docs show a stand-in for the reader's own server.
  const mcpUrl = `${m.EXAMPLE_SERVER}/mcp`;
  const attr = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  // In the written-out pages, the app's in-page addresses (#/docs/…, #/privacy) become real ones, which crawlers
  // follow; the app, once it starts, draws its own pages with #/ links as before.
  const realLinks = (html) => html.replace(/href="#\/(docs\/[a-z0-9-]+|privacy|terms|impressum|cookies|security|compare)"/g, 'href="/$1"');
  const page = (drawn, title, path, description, extraHead = "") => {
    // Marked: index.html hides it when the app is about to draw another page (see its first script).
    const body = realLinks(drawn.replace(/^<div class="(lp|dx)">/, '<div class="$1" data-prerendered>'));
    let html = shell
      .replace('<main id="app"><p class="narrow">Loading…</p></main>', () => `<main id="app">${body}</main>`)
      .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
      .replace(/<link rel="canonical" href="[^"]*" \/>/, () => `<link rel="canonical" href="${site}${path}" />`)
      .replace(/<meta property="og:url" content="[^"]*" \/>/, () => `<meta property="og:url" content="${site}${path}" />`);
    if (description)
      html = html
        .replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${attr(description)}" />`)
        .replace(/<meta property="og:title" content="[^"]*" \/>/, () => `<meta property="og:title" content="${attr(title)}" />`)
        .replace(/<meta property="og:description" content="[^"]*" \/>/, () => `<meta property="og:description" content="${attr(description)}" />`)
        .replace(/<meta name="twitter:title" content="[^"]*" \/>/, () => `<meta name="twitter:title" content="${attr(title)}" />`)
        .replace(/<meta name="twitter:description" content="[^"]*" \/>/, () => `<meta name="twitter:description" content="${attr(description)}" />`);
    if (extraHead) html = html.replace("</head>", () => `${extraHead}\n  </head>`);
    if (!html.includes(body)) throw new Error("index.html has no <main id=\"app\"> to prerender into");
    const said = /<meta name="description" content="([^"]*)"/.exec(html)?.[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&") ?? "";
    if (said.length < 70 || said.length > 160)
      throw new Error(`${path}: its description is ${said.length} characters; search engines want 70 to 160 ("${said.slice(0, 60)}…")`);
    return html;
  };
  const landing = m.landingHtml({ firstPrompt: m.FIRST_PROMPT });
  const title = /<title>([^<]*)<\/title>/.exec(shell)?.[1] ?? "CoDesignFlo";
  writeFileSync(`${out}/index.html`, page(landing, title, "/", "", faqJsonLd(landing)));
  // Each legal page's own summary (they said the home page's).
  const legalDescriptions = {
    privacy: "What codesignflo.com collects (visit counts with your consent, the chat assistant), why, who receives it, and your rights. Your projects stay on your server.",
    terms: "The terms for codesignflo.com and the open-source CoDesignFlo software: the Figma plugin, the CLI and the server your team runs itself.",
    impressum: "Impressum of CoDesignFlo: who runs codesignflo.com (OrkestralAI UG, Berlin), how to contact us, and the legal disclosure under § 5 DDG.",
    cookies: "codesignflo.com sets no cookies. What it keeps in your browser, what loads only with your consent, and how to change your choice.",
    security: "How to report a security vulnerability in CoDesignFlo (the Figma plugin, the CLI, the server or this website), and what happens next.",
  };
  for (const p of m.LEGAL_PAGES)
    writeFileSync(`${out}/${p}.html`, page(m.legalHtml(p), `${m.LEGAL_TITLES[p]} — CoDesignFlo`, `/${p}`, legalDescriptions[p]));
  const compareDescription =
    "CoDesignFlo next to story.to.design, Figma's MCP, Anima and Builder.io: Figma kept current from the code, edits sent as changes, a check against the design.";
  writeFileSync(`${out}/compare.html`, page(m.compareHtml(), `${m.COMPARE_TITLE} — CoDesignFlo`, "/compare", compareDescription));
  const docs = m.docPages({ mcpUrl });
  mkdirSync(`${out}/docs`, { recursive: true });
  // A summary alone is often under 70 characters, which search engines treat as too short: it's followed by who
  // that part of the docs is for.
  const forWhom = {
    "Getting started": "CoDesignFlo docs: Figma kept in sync with your code.",
    "For designers": "CoDesignFlo docs for designers using the Figma plugin.",
    "For developers": "CoDesignFlo docs for developers and their coding agents.",
    "Teams and data": "CoDesignFlo docs: people, notifications and your data.",
  };
  for (const d of docs)
    writeFileSync(
      `${out}/docs/${d.slug}.html`,
      page(m.docHtml(d.slug, { mcpUrl }), `${d.title} — CoDesignFlo docs`, `/docs/${d.slug}`, `${d.summary} ${forWhom[d.group] ?? "From the CoDesignFlo docs."}`),
    );
  // Any other address: a real "not found" page, served with status 404 (see the Vercel routes).
  const notFound = `<div class="lp lp-404">
  ${m.siteHeaderHtml()}
  ${m.legalSection("Error 404", "Page not", "found", `<p>This page doesn't exist, or it moved. Here's where to go instead:</p>
    <p class="lp-404-links"><a class="lp-button" href="/">Home</a><a class="lp-button lp-outline" href="/docs/overview">Docs</a><a class="lp-button lp-outline" href="/compare">Compare</a></p>`)}
  ${m.footerHtml()}
</div>`;
  writeFileSync(
    `${out}/404.html`,
    page(notFound, "Page not found — CoDesignFlo", "/404", "This page doesn't exist on codesignflo.com. Find CoDesignFlo's home page, docs and comparison from here.", '    <meta name="robots" content="noindex" />'),
  );
  writeFileSync(`${out}/sitemap.xml`, sitemap(site, ["/", "/compare", ...docs.map((d) => `/docs/${d.slug}`), ...m.LEGAL_PAGES.map((p) => `/${p}`)]));
  writeFileSync(`${out}/llms.txt`, llmsTxt(site, docs));
  writeFileSync(`${out}/llms-full.txt`, llmsFull(site, docs));
}

/** Every public address, the home page first. */
function sitemap(site, paths) {
  const prio = (p) => (p === "/" ? "1.0" : p === "/compare" || p.startsWith("/docs/") ? "0.8" : "0.3");
  const urls = paths.map((p) => `  <url><loc>${site}${p}</loc><priority>${prio(p)}</priority></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** HTML to plain text: what a page says, without its markup. */
function text(html) {
  // Tabs (one panel per agent): each panel gets its tab's name as a heading; the buttons themselves (tabs, Copy)
  // and code blocks' label bars aren't content.
  const tabs = Object.fromEntries([...html.matchAll(/<button[^>]*data-tab="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)].map(([, k, v]) => [k, v]));
  return html
    .replace(/<div class="dx-tabpanel" data-panel="([^"]+)"[^>]*>/g, (_, k) => `\n\n### ${tabs[k] ?? k}\n`)
    .replace(/<div class="dx-code-bar">[\s\S]*?<\/div>/g, "")
    .replace(/<button[^>]*>[\s\S]*?<\/button>/g, "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/<h2[^>]*>(?:<a[^>]*>#<\/a>)?([\s\S]*?)<\/h2>/g, "\n\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, "\n\n### $1\n")
    .replace(/<li[^>]*>/g, "\n- ")
    .replace(/<\/(p|ul|ol|pre|table|tr|div)>/g, "\n")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/t[dh]>/g, " | ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** /llms.txt (llmstxt.org): what CoDesignFlo is, in plain sentences, and where each part is explained. */
function llmsTxt(site, docs) {
  const groups = [...new Set(docs.map((d) => d.group))];
  return `# CoDesignFlo

> CoDesignFlo keeps Figma in sync with your app's Storybook and sends designers' changes to your coding agent. It renders the app's Storybook in a browser and compiles what it drew into real Figma components (variants, auto layout, design tokens as variables) on a Figma page called Live, updated on every commit. Designers edit a copy in Figma and mark it "Ready for dev"; the developer's coding agent (Claude Code, Cursor, Codex, Gemini CLI, VS Code, Windsurf, Cline) gets only what changed over MCP, and each sync checks whether the code now matches the design.

- Open source and self-hosted: a team runs its own CoDesignFlo server with Docker Compose. Free, with no seats or limits. Code: https://github.com/orkestralai/codesignflo
- How to run it: ${site}/docs/self-hosting
- Coding agents connect to the team's own server over MCP, at its address followed by /mcp (Streamable HTTP, OAuth sign-in).
- Licences: the Figma plugin, the CLI and the core engine are MIT; the server is under the Functional Source License (free for a team's own use; each release becomes Apache 2.0 after two years).

## Pages

- [Home](${site}/): what CoDesignFlo does, how to get started and FAQ
- [How CoDesignFlo compares](${site}/compare): with story.to.design, Figma's MCP server and code layers, Anima and Builder.io
- [Full docs as plain text](${site}/llms-full.txt)

${groups
  .map((g) => `## Docs: ${g}\n\n${docs.filter((d) => d.group === g).map((d) => `- [${d.title}](${site}/docs/${d.slug}): ${text(d.summary)}`).join("\n")}`)
  .join("\n\n")}

## Optional

- [Privacy policy](${site}/privacy)
- [Terms](${site}/terms)
- [Security](${site}/security)
`;
}

/** /llms-full.txt: every docs page as plain text, in order. */
function llmsFull(site, docs) {
  return `# CoDesignFlo docs\n\nSource: ${site}/docs. Generated from the website's docs.\n\n${docs
    .map((d) => `# ${d.title}\n\nURL: ${site}/docs/${d.slug}\n\n${text(d.summary)}\n\n${text(d.html)}`)
    .join("\n\n---\n\n")}\n`;
}

/** The landing page's FAQ as schema.org FAQPage data (taken from the page itself, so it always says the same). */
function faqJsonLd(landing) {
  const qas = [...landing.matchAll(/<div class="lp-qa"><h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/div>/g)].map(([, q, a]) => ({
    "@type": "Question",
    name: text(q),
    acceptedAnswer: { "@type": "Answer", text: text(a) },
  }));
  if (!qas.length) return "";
  const json = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qas }).replace(/</g, "\\u003c");
  return `    <script type="application/ld+json">${json}</script>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`website in ${await buildSite()}`);
