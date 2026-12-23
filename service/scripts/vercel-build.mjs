// codesignflo.com's build (Vercel, Build Output API v3): static pages only. It runs no service: teams run their own
// CoDesignFlo server (server/, selfhost/). Run from the repository root by vercel.json; needs @codesignflo/core built.
// No environment variables.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PATHS, SECURITY_HEADERS } from "../server/routes.mjs";
import { buildSite } from "../web/build.mjs";

const out = `${fileURLToPath(new URL("../../", import.meta.url))}.vercel/output`;
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/static`, { recursive: true });
await buildSite(`${out}/static`);
// What the hosted service's addresses answer, for coding agents, plugins and CLIs still set up for it.
writeFileSync(
  `${out}/static/gone.json`,
  JSON.stringify({
    error: "gone",
    message:
      "codesignflo.com no longer hosts projects. CoDesignFlo is open source: run your own server (https://codesignflo.com/docs/self-hosting) and connect to its address.",
  }),
);

const escaped = PATHS.map((p) => p.replace(/[.]/g, "\\."));
const to = (Location) => ({ status: 308, headers: { Location } });
writeFileSync(
  `${out}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        // The admin app went with the hosted service.
        { src: "^/.*$", has: [{ type: "host", value: "admin.codesignflo.com" }], ...to("https://codesignflo.com/") },
        { src: "^/.*$", headers: SECURITY_HEADERS, continue: true },
        // Search engines index codesignflo.com only.
        ...["codesignflo.vercel.app", "codesignflo-dev.vercel.app"].map((host) => ({
          src: "^/.*$",
          has: [{ type: "host", value: host }],
          headers: { "x-robots-tag": "noindex" },
          continue: true,
        })),
        // The hosted service, closed: its MCP and API say where to go instead (410, any method).
        { src: `^/(${escaped.join("|")}|api/.*)/?$`, dest: "/gone.json", status: 410 },
        // Its pages and its plugin lead to running your own.
        { src: "^/(signin|connect|plugin\\.zip|docs/billing)/?$", ...to("/docs/self-hosting") },
        { handle: "filesystem" },
        // The legal pages, written out at build time (readable without JavaScript).
        { src: "^/(privacy|terms|impressum|cookies|security|compare)/?$", dest: "/$1.html" },
        // The docs, one page per address.
        { src: "^/docs/?$", dest: "/docs/overview.html" },
        { src: "^/docs/([a-z0-9-]+)/?$", dest: "/docs/$1.html" },
        // Anything else: the "not found" page, with status 404 (it was the home page with 200, a "soft 404").
        { src: "^/.*$", dest: "/404.html", status: 404 },
      ],
    },
    null,
    2,
  ),
);
console.log(`Vercel output in ${out}: the website`);
