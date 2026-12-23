// The landing page: what CoDesignFlo is and how a team runs its own (open source, self-hosted: the page offers no
// hosted service).
// Its look follows OrkestralAI's site: heavy uppercase titles with one phrase on blue, square black buttons and
// outlined cards, light bands with one dark one, and a dark product preview.

import { footerHtml, REPO_URL, siteHeaderHtml } from "./legal.ts";

/** CoDesignFlo's Discord: questions, feedback, feature requests (the FAQ's banner). */
const DISCORD_URL = "https://discord.gg/6HSu3tywW";
const repoLink = (path: string, label: string) =>
  `<a href="${REPO_URL}${path}" target="_blank" rel="noopener">${label}</a>`;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type LandingConfig = {
  /** The first thing a developer asks their agent. */
  firstPrompt: string;
};

const LOOP = [
  {
    title: "Code",
    body: "Your app's Storybook: its components and page stories, as your developers build them.",
  },
  {
    title: "Live",
    body: "A page in your Figma file that mirrors the app: real components with their variants, every page as the browser draws it, and a screenshot of the app beside each one. It updates when the code changes.",
  },
  {
    title: "Proposals",
    body: "The designer claims what the developers built, a new component or a whole page, and fixes the look on a copy of it in Figma. Live stays the truth of the code until the fix lands.",
  },
  {
    title: "Back to code",
    body: "The developer's coding agent gets the proposal as precise instructions, implements it, and syncs. When the code matches, the proposal closes and Live shows it.",
  },
];

/** The demo video: the developer ships, the designer fixes the look, the code follows. Loaded only when played. */
/** The ticker under the hero: the Day to day titles (the same words as further down, so it's decorative). */
const TICKER = ["Only what changed is redrawn", "Only your change reaches the code", "Your branches, in Figma", "Nothing gets lost", "Everyone knows who's on what", "Your components, linked"];

const PREVIEW = `<div class="lp-product">
  <video controls playsinline preload="none" poster="/demo-poster.jpg" aria-label="CoDesignFlo demo: a developer ships a badge, the designer fixes its colour in Figma, and the code follows">
    <source src="/demo.mp4" type="video/mp4">
  </video>
</div>`;

export function landingHtml(c: LandingConfig): string {
  const loop = LOOP.map(
    (s, i) => `<li class="lp-step"><span class="lp-n">0${i + 1}</span><h3>${s.title}</h3><p>${s.body}</p></li>`,
  ).join("");
  return `<div class="lp">
  ${siteHeaderHtml()}

  <section class="lp-hero lp-white">
    <div class="lp-container">
      <p class="lp-eyebrow lp-boxed">Design and code, in one loop</p>
      <h1 class="lp-title"><span class="lp-line">Your app in Figma.</span> <span class="lp-line lp-hl-text">Your designs in code.</span></h1>
      <p class="lp-lead">Your developers ship faster than you design? Let them. What they build lands in Figma, you fix the look, and their coding agent builds your fix.</p>
      <div class="lp-cta">
        <a class="lp-button lp-big" href="#start" data-scroll="start">Get started</a>
        <a class="lp-button lp-big lp-outline" href="${REPO_URL}" target="_blank" rel="noopener">View on GitHub</a>
      </div>
      <p class="lp-free">Free and open source <span>·</span> runs on your own server <span>·</span> no seats, no limits</p>
      <div class="lp-chips"><span class="lp-muted">Works with</span><span class="lp-chip">Figma desktop · free plan too</span><span class="lp-chip">Claude Code · Cursor · VS Code</span></div>
      ${PREVIEW}
    </div>
  </section>

  <div class="lp-marquee" aria-hidden="true"><div class="lp-marquee-track">${[0, 1]
    .map(() => TICKER.map((t) => `<span>${t}</span><b>✦</b>`).join(""))
    .join("")}</div></div>

  <section id="about" class="lp-section lp-paper">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow">About</p>
        <h2 class="lp-title-sm">What CoDesignFlo <span class="lp-hl-text">is.</span></h2>
        <p class="lp-lead">A collaboration tool for software teams that tracks changes on both sides. What the developers build is redrawn in Figma only where the code changed; what the designers change goes back to the code as exactly that change, for their coding agent to build. Feature branches show up in Figma as they do in your repo.</p>
      </div>
      <div class="lp-grid lp-three lp-about">
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Who it's for</p><h3>Teams that code with AI and design in Figma</h3><p>Product teams, agencies and freelancers.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Works with</p><h3>Storybook, Figma and your agent</h3><p>Figma desktop (free plan too), and Claude Code, Cursor, VS Code or any agent that speaks MCP.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Stays yours</p><h3>Everything on your own server</h3><p>The app is drawn on your computer, and only what Figma needs goes to your server. Your source code is never uploaded.</p></div>
      </div>
    </div>
  </section>

  <section id="how" class="lp-section lp-dark">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow lp-blue-text">How it works</p>
        <h2 class="lp-title-sm">Four places. <span class="lp-hl-text">One loop.</span></h2>
        <p class="lp-lead lp-on-dark">Nobody exports, uploads or redraws anything: the code draws Live, the designer changes a copy, the agent brings it back.</p>
      </div>
      <ol class="lp-loop">${loop}</ol>
    </div>
  </section>

  <section class="lp-section lp-white">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow">Day to day</p>
        <h2 class="lp-title-sm">No more <span class="lp-hl-text">handoff.</span></h2>
      </div>
      <div class="lp-grid lp-three">
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Code → Figma</p><h3>Only what changed is redrawn</h3><p>Each commit on the Live branch updates Live component by component: new ones appear, changed ones are redrawn only where they changed, and the rest stay untouched. Each page carries a screenshot of the app as the browser draws it, to compare.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Figma → code</p><h3>Only your change reaches the code</h3><p>The designer sends a proposal, and the agent gets just what changed: a padding, a colour as a token, a layer. It builds that, and each sync checks it's in. Questions go back to the designer from inside the agent.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Both ways</p><h3>Nothing gets lost</h3><p>Hand-made tweaks in Live can be kept as design. Clashes between a proposal and code that moved meanwhile are flagged, with the designer's version winning by default.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Teams</p><h3>Everyone knows who's on what</h3><p>Designers and developers each sign in with their own account. One designer works on a component at a time, developers say what they're building, and everyone can hear about it by email or Slack.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Branches</p><h3>Your branches, in Figma</h3><p>Connect a feature branch and it gets its own lane beside Live, kept up to date as the branch moves: only what differs from Live, so the designer reviews it before it's merged. Merge it and the lane goes.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Design system</p><h3>Your components, linked</h3><p>Link your Figma components to the code's: Live's pages are drawn with yours, and each pair shows where your design and the app differ.</p></div>
      </div>
    </div>
  </section>

  <section id="open-source" class="lp-section lp-paper">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow">Open source</p>
        <h2 class="lp-title-sm">Yours <span class="lp-hl-text">to run.</span></h2>
        <p class="lp-lead">The whole of CoDesignFlo on a machine you choose: Live, proposals, the plugin panel, branches, coding agents over MCP. No billing, no limits.</p>
      </div>
      <div class="lp-grid lp-three">
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Where it runs</p><h3>A laptop, an office computer or a small server</h3><p>It's one Docker Compose setup. Start on a developer's laptop and move to a server later; designers and developers on different computers work through its address.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Who gets in</p><h3>Only people you invite</h3><p>Everyone has their own account on your server, with email and password. Designers download a Figma plugin made for it from its Set up page.</p></div>
        <div class="lp-card lp-lift"><p class="lp-eyebrow lp-blue-text">Your data</p><h3>It stays with you</h3><p>Designs, history and screenshots live in your server's database and storage. Nothing is sent to us, and one script backs it all up.</p></div>
      </div>
      <p class="lp-vat">The Figma plugin, the CLI and the engine are MIT-licensed. The server and its setup are under the Functional Source License: free for your own use, including running it for your team or your clients, not for offering a competing service; each release becomes Apache 2.0 after two years.</p>
      <p class="lp-compare-cta"><a href="/compare">How CoDesignFlo compares with story.to.design, Figma, Anima and Builder.io →</a></p>
    </div>
  </section>

  <section id="start" class="lp-section lp-white">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow">Get started</p>
        <h2 class="lp-title-sm">One server. <span class="lp-hl-text">Then both sides.</span></h2>
        <p class="lp-lead">One person starts the server for the team. Designers and developers then connect to it, from their own computers.</p>
      </div>
      <div class="lp-card lp-server">
        <p class="lp-eyebrow lp-blue-text">First, once</p>
        <h3>Start your server</h3>
        <ol>
          <li>You need Docker with Compose v2, Node 22, about 1 GB of free memory and 6 GB of disk. Get the code:
            <pre>git clone ${REPO_URL}
cd codesignflo/selfhost
cp .env.example .env</pre></li>
          <li>In <code>.env</code>, set <code>PUBLIC_URL</code> to the address your team will open. Just trying it on your own computer? Keep <code>http://localhost:8080</code>.</li>
          <li>Create its keys and start it:
            <pre>node scripts/generate-keys.mjs
docker compose pull
docker compose up -d</pre></li>
          <li>Open the address and create the first account with the setup code the script printed. That account is the admin.</li>
        </ol>
        <p class="lp-note">The ${repoLink("/blob/main/selfhost/GUIDE.md", "self-hosting guide")} covers the rest: reaching it from other computers, HTTPS, emails, backups and updates.</p>
      </div>
      <div class="lp-grid lp-two">
        <div class="lp-card">
          <p class="lp-eyebrow lp-blue-text">For designers</p>
          <h3>Bring your file</h3>
          <ol>
            <li>On your server, open <i>Set up</i> and download the Figma plugin. Unzip it somewhere it can stay.</li>
            <li>In the Figma desktop app: <i>Plugins › Development › Import plugin from manifest</i>, and pick its <code>manifest.json</code>.</li>
            <li>Open your team's file, run the plugin, sign in and choose <i>Start a project for this file</i>. New here? Choose <i>Try a demo</i> in an empty file first.</li>
            <li>Invite your developer from <i>People</i>. Live appears after their first sync.</li>
          </ol>
          <p class="lp-note">Then: browse Live, claim what you want to change, edit your copy in Proposals and send it to dev. <a href="#/docs/designers">Read the designers' guide</a>.</p>
        </div>
        <div class="lp-card">
          <p class="lp-eyebrow lp-blue-text">For developers</p>
          <h3>Bring your agent</h3>
          <ol>
            <li>Point the CLI at your server and sign in:
              <pre>npx @codesignflo/cli connect https://your-server
npx @codesignflo/cli login</pre></li>
            <li>Connect your coding agent. With Claude Code:
              <pre>claude mcp add --transport http --scope user \\
  codesignflo https://your-server/mcp</pre>
              Cursor, VS Code and others: <a href="#/docs/connect">one step each</a>.</li>
            <li>In your app's folder, ask your agent: <b>"${esc(c.firstPrompt)}"</b>. It links the repo, picks the branch that updates Live, and invites your designer.</li>
            <li>Sync after UI changes, or let Live update on every commit to that branch.</li>
          </ol>
          <p class="lp-note">Your agent asks CoDesignFlo what the designer sent, gets each design as instructions, and syncs until it says "looks done". <a href="#/docs/developers">Read the developers' guide</a>.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="lp-section lp-paper">
    <div class="lp-container">
      <div class="lp-head">
        <p class="lp-eyebrow">Good to know</p>
        <h2 class="lp-title-sm"><span class="lp-hl-text">F.A.Q.</span></h2>
      </div>
      <div id="faq" class="lp-faq">
        <div class="lp-qa"><h3>Do we need a design before we build?</h3><p>No, and that's the point. Developers and their coding agents build first; what they build shows up in Figma as <i>New in code</i>, as the app really draws it. The designer fixes what needs it and sends it back, and the agent builds the fix. Designing first works too.</p></div>
        <div class="lp-qa"><h3>What does my app need?</h3><p>A git repository with Storybook (React), and stories for your components and pages. CoDesignFlo renders them in a real browser on the developer's machine. Your code never leaves it; only what Live needs goes to your server.</p></div>
        <div class="lp-qa"><h3>Which Figma plan?</h3><p>Any, including free. The plugin runs in the Figma desktop app and adds two pages to your file: Live and Proposals (and a third, Design System, if you want it). Developers don't need Figma at all.</p></div>
        <div class="lp-qa"><h3>What does it cost?</h3><p>Nothing. There are no seats, plans or limits: you run it on a computer you have, or on a small cloud server you pay your provider for.</p></div>
        <div class="lp-qa"><h3>Does Figma need to stay open?</h3><p>Updates are applied by the plugin when someone has the file open. Keep Figma's window visible while it works: Figma slows plugins down in a window you can't see.</p></div>
        <div class="lp-qa"><h3>What do you collect?</h3><p>From your server: nothing. Your designs, your app's screenshots and the diagnostics all stay on it.</p></div>
        <div class="lp-qa"><h3>Is CoDesignFlo open source?</h3><p>Yes. The Figma plugin, the CLI and the engine are MIT. The server and its setup are under the Functional Source License: use, change and run them for your team or your clients, just don't offer them as a competing service; each release becomes Apache 2.0 two years after it's published.</p></div>
        <div class="lp-qa"><h3>Do I need a server to try it?</h3><p>No. It runs on your own computer with Docker: keep the default address, open an empty Figma file and choose <i>Try a demo</i> in the plugin. A sample app and a simulated developer show the whole loop.</p></div>
        <div class="lp-qa"><h3>We already have a design system in Figma.</h3><p>Bring it onto a Design System page: instances from your team library, or copies. Link each component to the code's (the plugin suggests the pairs), and Live's pages are drawn with yours, each pair showing where it differs from what the app draws. The code's components you haven't got wait there to be accepted, matched or ignored.</p></div>
        <div class="lp-ask"><h3>Still have a question?</h3><p>Ask our support assistant anything about CoDesignFlo, and get an answer right away.</p><a class="lp-button lp-primary" href="mailto:contact@orkestralai.com?subject=CoDesignFlo" data-chat>Chat with support</a></div>
      </div>
      <div class="lp-discord">
        <span class="lp-discord-stamp">Community</span>
        <div class="lp-discord-text">
          <p class="lp-discord-title">Talk to us on Discord.</p>
          <p>Ask questions, give feedback and request new features, straight to the people building CoDesignFlo.</p>
        </div>
        <a class="lp-button lp-primary lp-big" href="${DISCORD_URL}" target="_blank" rel="noopener">Join the Discord</a>
      </div>
    </div>
  </section>

  ${footerHtml()}
</div>`;
}
