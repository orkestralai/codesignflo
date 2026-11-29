// How CoDesignFlo compares with the tools teams weigh it against: a public page (/compare, #/compare), written out
// at build time like the legal pages. Every claim about another product comes from that product's own public
// pages (linked under the table) and says when it was checked; their prices aren't repeated here (they change,
// and third-party listings disagree): each column links to the product instead.
import { footerHtml, page, siteHeaderHtml } from "./legal.ts";
import { FREE_SENDS, SEAT_EUR } from "./pricing.ts";

export const COMPARE_TITLE = "How CoDesignFlo compares";
/** When the other products' pages were last read for this page. */
const CHECKED = "late November 2026";

type Product = { name: string; href: string };
const US: Product = { name: "CoDesignFlo", href: "#/" };
const THEM: Product[] = [
  { name: "story.to.design", href: "https://divriots.com/story.to.design/" },
  { name: "Figma (MCP server, code layers)", href: "https://developers.figma.com/docs/figma-mcp-server/" },
  { name: "Anima", href: "https://www.animaapp.com/" },
  { name: "Builder.io", href: "https://www.builder.io/" },
];

/** One row: the question, CoDesignFlo's answer, then each other product's (same order as THEM). */
type Row = { q: string; us: string; them: [string, string, string, string] };
const NOT_FOUND = '<span class="lp-muted">Not that we found</span>';
const CODE_TO_FIGMA_ONLY = '<span class="lp-muted">Code → Figma only</span>';

const ROWS: Row[] = [
  {
    q: "Your Storybook as real Figma components",
    us: "Yes: components with variants, auto layout, design tokens as variables, and full pages",
    them: [
      "Yes: components with variants from the stories' args",
      "Captures running UI as standard (flat) layers, bound to variables where the file has a library",
      "Copies its own generated code back as auto-layout layers",
      "Imports web pages as layers",
    ],
  },
  {
    q: "Figma stays current with the code",
    us: "Automatically, on every commit; each branch shows beside Live before it's merged",
    them: ["You're notified when Storybook changes and update in a click", "On demand, when you or an agent asks", NOT_FOUND, NOT_FOUND],
  },
  {
    q: "The designer's edits reach the code as",
    us: "Only what changed: properties, layers, text, tokens, against a design generated from the code",
    them: [CODE_TO_FIGMA_ONLY, "The agent reads the frame as it is now", "The agent reads the frame as it is now", "The agent reads the frame as it is now"],
  },
  {
    q: "Checks the code matches the design",
    us: "Yes: every sync counts the designer's changes in the code, and the proposal closes when they match",
    them: [CODE_TO_FIGMA_ONLY, "Screenshots for the agent to look at; no comparison", NOT_FOUND, "Review agents check style, accessibility, security and performance"],
  },
  {
    q: "Works with your own coding agent",
    us: "Yes, over MCP: Claude Code, Cursor, Codex, Gemini CLI, VS Code, Windsurf, Cline",
    them: ['<span class="lp-muted">No AI integration</span>', "Yes, through Figma's MCP server", "Yes: an MCP server and a VS Code extension", "Its own agent, delivering changes as pull requests"],
  },
  {
    q: "The designer stays in Figma",
    us: "Yes: an ordinary Figma design file",
    them: ["Yes", "Yes", "Partly", "Visual edits happen in Builder's own editor"],
  },
  {
    q: "Open source",
    us: "Yes: the Figma plugin, the CLI/MCP server and the core engine (MIT); the service can be self-hosted",
    them: ["No", "No", "No", "No"],
  },
  {
    q: "Price",
    us: `Developers free. €${SEAT_EUR} per designer a month (VAT included), ${FREE_SENDS} designs sent to dev free first. Free when self-hosted.`,
    them: ["See their pricing", "Included with paid Figma seats", "See their pricing", "See their pricing"],
  },
];

const SOURCES: [string, string][] = [
  ["story.to.design", "https://divriots.com/story.to.design/"],
  ["Figma: Code to canvas", "https://help.figma.com/hc/en-us/articles/42495237955095-Code-to-canvas"],
  ["Figma MCP server", "https://developers.figma.com/docs/figma-mcp-server/"],
  ["Figma MCP tools", "https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/"],
  ["Anima: Copy to Figma", "https://animaapp.com/blog/product-updates/two-major-features-for-the-figma-workflow-mid-project-import-copy-to-figma"],
  ["Anima docs", "https://docs.animaapp.com/docs/translate-figma-into-code"],
  ["Builder.io: HTML to Figma", "https://www.builder.io/blog/html-to-figma"],
  ["Builder.io: key concepts", "https://www.builder.io/c/docs/key-concepts-fusion"],
  ["Builder.io vs Figma Make", "https://www.builder.io/compare/builder-vs-figma-make"],
];

const link = (p: Product) =>
  p.href.startsWith("#") ? `<a href="${p.href}">${p.name}</a>` : `<a href="${p.href}" target="_blank" rel="noreferrer">${p.name}</a>`;

function table(): string {
  const head = `<tr><th></th><th>${link(US)}</th>${THEM.map((p) => `<th>${link(p)}</th>`).join("")}</tr>`;
  const rows = ROWS.map((r) => `<tr><th>${r.q}</th><td><b>${r.us}</b></td>${r.them.map((t) => `<td>${t}</td>`).join("")}</tr>`).join("");
  return `<div class="lp-table"><table>${head}${rows}</table></div>`;
}

const sources = () =>
  SOURCES.map(([t, u]) => `<a href="${u}" target="_blank" rel="noreferrer">${t}</a>`).join(" · ");

function body(): string {
  return `<p class="lp-compare-lede">Each of these tools does part of the job well. What CoDesignFlo adds is the loop: Figma redrawn from the real app on every commit, the designer's edits sent to your coding agent as exact changes, and a check that closes the request only when the code matches.</p>
    ${table()}
    <p class="lp-muted lp-compare-note">About the other products: from their own public pages, checked ${CHECKED}. Products change fast; if something here is out of date, tell us at <a href="mailto:contact@orkestralai.com">contact@orkestralai.com</a> and we'll fix it.</p>

    <div class="lp-compare-post">
    <h2>Two halves of one loop</h2>
    <p>When developers build with coding agents, the work between design and code runs in two directions. The app has to get into Figma, so designers review what actually shipped. And the designer's changes have to get back into the code, without being lost on the way. Most tools pick one direction and do it well. The difference shows when a team needs both, every day, on the same components.</p>

    <h2>Getting the app into Figma</h2>
    <p>story.to.design is the closest to CoDesignFlo on this side. It turns Storybook stories into real Figma components, with variants read from the stories' args. When Storybook changes, it lets you know, and you update Figma in a click. If what you want is a component library in Figma that you refresh when you choose, it does that job.</p>
    <p>Figma's own "code to canvas" takes a different route: an agent captures the running UI as standard Figma layers, bound to variables where the file has a library. It's a quick way to get a screen into Figma, as it is at that moment.</p>
    <p>CoDesignFlo keeps Figma current instead of taking snapshots. Every commit redraws a page called Live, with components, variants, auto layout, design tokens as variables, and full pages built from those components. A branch shows beside Live before it's merged, so it can be reviewed before it ships. Nobody has to remember to update the file, which is usually the part that stops happening.</p>

    <h2>Getting the designer's changes into code</h2>
    <p>On this side, Figma's MCP server, Anima and Builder.io all help an agent turn a design into code. The agent reads the frame as it is now, together with context like variables and component mappings, and works out what to build. That works well for something new.</p>
    <p>For a change to something that already exists, the agent has to work out what the designer changed, and it can rewrite parts nobody touched. Because CoDesignFlo's Figma file is generated from the code, it knows exactly what the designer started from, so it sends only the difference: this padding, this colour as a token, this layer. Then each sync checks the code against the design, and the request closes when they match. We haven't found that check in the other tools: Figma's MCP gives the agent screenshots to look at, and Builder.io's review agents look at style, accessibility, security and performance.</p>

    <h2>When another tool is the better choice</h2>
    <p>If you mainly want your Storybook in Figma as a library, refreshed on your schedule, and no loop back to code, story.to.design is simpler. If your team works on the canvas with Figma's own agent tools, that's a natural setup, and CoDesignFlo can run beside Figma's MCP server: it adds the mirror of the shipped app, the change list and the check. And if you're generating new code from designs, or want designers to edit in a visual editor outside Figma, Anima and Builder.io are built for that.</p>

    <h2>What you need to use CoDesignFlo</h2>
    <p>Your app's components in Storybook, since that's what Live is drawn from; the Figma desktop app with the CoDesignFlo plugin; and a coding agent that supports remote MCP servers (Claude Code, Cursor, Codex, Gemini CLI and others), or the CLI. Developers don't pay; designers send their first ${FREE_SENDS} designs free, then a seat is €${SEAT_EUR} a month. On your own server it's free.</p>
    <p>The quickest way to judge is to try it: the Figma plugin has a demo with a sample app and a simulated developer, and shows the whole loop in a couple of minutes. Start from <a href="#/">how it works</a>, or read the <a href="#/docs/overview">docs</a>.</p>

    <p class="lp-muted lp-compare-sources">Sources: ${sources()}.</p>
    </div>`;
}

/** The comparison page, with the landing page's header and footer. */
export function compareHtml(): string {
  return `<div class="lp">
  ${siteHeaderHtml()}
  <div class="lp-compare">${page("Compare", "How CoDesignFlo", "compares", body())}</div>
  ${footerHtml()}
</div>`;
}
