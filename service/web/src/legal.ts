// The footer (adapted from OrkestralAI's) and the legal pages: privacy policy, terms and impressum. CoDesignFlo
// is run by OrkestralAI UG; the impressum is OrkestralAI's, the policy and terms cover this website
// and the open-source software (nothing is hosted here: a team's projects are on its own server). Have them reviewed before relying on them.

import { logoSvg } from "./logo.ts";

export const LEGAL_PAGES = ["privacy", "terms", "impressum", "cookies", "security"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];
export const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: "Privacy policy",
  terms: "Terms",
  impressum: "Impressum",
  cookies: "Cookies and storage",
  security: "Security",
};

const CONTACT = "contact@orkestralai.com";
const UPDATED = "Last updated: December 23rd, 2026";
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;

/** The public site's GitHub repository (the header's GitHub link). */
export const REPO_URL = "https://github.com/orkestralai/codesignflo";

/**
 * The header of every public page (landing, comparison, legal): the same brand and links everywhere. The section
 * links (data-scroll) scroll on the landing page and, from another page, open it at that section.
 */
export function siteHeaderHtml(): string {
  return `<header class="lp-top">
    <a href="#/" class="lp-brand">${logoSvg(26)}CoDesignFlo</a>
    <span class="grow"></span>
    <nav class="lp-top-nav" aria-label="Main">
    <a href="#how" data-scroll="how" class="lp-nav">How it works</a>
    <a href="#open-source" data-scroll="open-source" class="lp-nav lp-nav-wide">Open source</a>
    <a href="#start" data-scroll="start" class="lp-nav">Get started</a>
    <a href="/compare" class="lp-nav lp-nav-wide">Compare</a>
    <a href="#/docs/overview" class="lp-nav">Docs</a>
    </nav>
    <a href="${REPO_URL}" target="_blank" rel="noopener" class="lp-button lp-small">GitHub</a>
  </header>`;
}

/**
 * Where CoDesignFlo is listed, shown above the footer: only real listings, each linking to our own page there. The
 * badge images are copies served from codesignflo.com (loading them from those sites would send every visitor's
 * address to them before any consent); add one to public/badges/ and a line here. SaaS Hunt's, CuratedAIBox's and Findly's are
 * the exceptions: their listings check for their own image address, so they load from their sites (named in the
 * privacy policy).
 */
const FEATURED: { name: string; href: string; img: string; w: number; h: number; alt?: string }[] = [
  // Product Hunt's badge is live (it shows the launch's standing), so it loads from Product Hunt (named in the privacy policy).
  {
    name: "Product Hunt",
    href: "https://www.producthunt.com/products/codesignflo?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-codesignflo",
    img: "https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1334554&theme=light&t=1796121381050",
    w: 250,
    h: 54,
    alt: "CoDesignFlo - Keep Figma in sync with the code your AI agents ship | Product Hunt",
  },
  { name: "Fazier", href: "https://fazier.com/launches/codesignflo.com", img: "/badges/fazier-featured.svg", w: 182, h: 43 },
  // "Launching soon" until the TinyLaunch launch (11 Dec): then their "launched" badge and our launch page's link.
  { name: "TinyLaunch", href: "https://tinylaunch.com", img: "/badges/tinylaunch-launching-soon.svg", w: 619, h: 188, alt: "Launching soon on TinyLaunch" },
  { name: "TinyShelf", href: "https://www.tinyshelf.co/?ref=codesignflo.com", img: "/badges/tinyshelf-featured.svg", w: 216, h: 64 },
  { name: "Twelve Tools", href: "https://twelve.tools", img: "/badges/twelvetools-featured.svg", w: 200, h: 54 },
  { name: "SaaS Hunt", href: "https://saashunt.site", img: "https://saashunt.site/images/badges/listed-light.svg", w: 280, h: 72, alt: "Listed on SaaS Hunt" },
  { name: "CuratedAIBox", href: "https://curatedaibox.com/?ref=badge", img: "https://curatedaibox.com/badges/curatedaibox-light.svg", w: 220, h: 60 },
  { name: "Findly.tools", href: "https://findly.tools/codesignflo?utm_source=codesignflo", img: "https://findly.tools/badges/findly-tools-badge-light.svg", w: 175, h: 55 },
];

/** The "Featured on" strip, or nothing while there's no listing to show. */
export function featuredHtml(): string {
  if (!FEATURED.length) return "";
  return `<section class="lp-featured" aria-label="Featured on">
  <div class="lp-container">
    <div class="lp-featured-box">
    <span class="lp-featured-stamp">As featured on</span>
    <div class="lp-featured-row">${FEATURED.map(
      (f) =>
        `<a href="${f.href}" target="_blank" rel="noopener"><img src="${f.img}" width="${f.w}" height="${f.h}" alt="${f.alt ?? `Featured on ${f.name}`}" loading="lazy"></a>`,
    ).join("")}</div>
    </div>
  </div>
</section>`;
}

export function footerHtml(): string {
  return `${featuredHtml()}<footer class="lp-footer">
  <div class="lp-container lp-footer-grid">
    <div>
      <a href="#/" class="lp-brand lp-footer-brand">${logoSvg(26)}CoDesignFlo</a>
      <p class="lp-footer-tagline">Your app in Figma, always as built. Your designs in code, through your coding agent.</p>
      <a class="lp-footer-by" href="https://orkestralai.com" target="_blank" rel="noreferrer">
        <span>Brought to you by</span>
        <span class="lp-footer-org"><img src="/orkestralai.svg" alt="" width="36" height="36" loading="lazy">OrkestralAI</span>
      </a>
    </div>
    <nav aria-label="Explore">
      <p class="lp-footer-head">Explore</p>
      <ul>
        <li><a href="#/" data-scroll="how">How it works</a></li>
        <li><a href="#/" data-scroll="start">Get started</a></li>
        <li><a href="#/docs/self-hosting">Run your own server</a></li>
        <li><a href="/compare">Compare</a></li>
        <li><a href="#/docs/designers">Docs for designers</a></li>
        <li><a href="#/docs/developers">Docs for developers</a></li>
        <li><a href="#/" data-scroll="faq">Good to know</a></li>
        <li><a href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a></li>
      </ul>
    </nav>
    <nav aria-label="Connect">
      <p class="lp-footer-head">Connect</p>
      <ul>
        <li><a href="mailto:${CONTACT}">Contact us</a></li>
        <li><a href="https://x.com/orkestralai" target="_blank" rel="noreferrer">Twitter/X</a></li>
        <li><a href="https://linkedin.com/company/orkestral-ai" target="_blank" rel="noreferrer">LinkedIn</a></li>
      </ul>
    </nav>
    <nav aria-label="Also by OrkestralAI">
      <p class="lp-footer-head">Also by OrkestralAI</p>
      <ul>
        <li><a href="https://www.orkestralai.com/" rel="noopener">OrkestralAI</a></li>
        <li><a href="https://theneverending.games/" rel="noopener">theNeverEnding.games</a></li>
      </ul>
    </nav>
    <nav aria-label="Legal">
      <p class="lp-footer-head">Legal</p>
      <ul>
        <li><a href="/privacy">Privacy policy</a></li>
        <li><a href="/terms">Terms</a></li>
        <li><a href="/impressum">Impressum</a></li>
        <li><a href="/cookies">Cookies and storage</a></li>
        <li><a href="/cookies" data-consent-open>Cookie settings</a></li>
        <li><a href="/security">Security</a></li>
      </ul>
    </nav>
  </div>
  <div class="lp-container lp-footer-bottom">
    <span>&copy; ${new Date().getFullYear()} OrkestralAI. All rights reserved.</span>
    <span>Built for designers and developers</span>
  </div>
</footer>`;
}

export const page = (eyebrow: string, title: string, highlight: string, body: string) => `<section class="lp-section lp-paper lp-legal">
  <div class="lp-container">
    <div class="lp-card lp-legal-card">
      <p class="lp-eyebrow" style="text-align:center">${eyebrow}</p>
      <h1 class="lp-title-sm" style="text-align:center">${title} <span class="lp-hl-text">${highlight}</span></h1>
      ${body}
    </div>
  </div>
</section>`;

export const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

const CONTROLLER = "OrkestralAI UG (haftungsbeschränkt), c/o Red Tape Translation UG (haftungsbeschränkt), Berliner Straße 69, 13189 Berlin, Germany";

function privacy(): string {
  return page(
    "Legal",
    "Privacy",
    "Policy",
    `<p class="lp-muted">${UPDATED}</p>
    <p>This policy explains what the website codesignflo.com collects, why, on what legal basis, who receives it, how long it's kept, and your rights. It also says what the CoDesignFlo software (the Figma plugin, the command-line tool and the server) does with data when your team runs it.</p>
    <h2>1. Who is responsible</h2>
    <p>The controller for this website under the EU General Data Protection Regulation (GDPR) is ${CONTROLLER}. Contact: ${mail}.</p>
    <h2>2. The software you run yourself</h2>
    ${list([
      "CoDesignFlo is open source and runs on your team's own server. Accounts, projects, designs, images and history are stored there. The Figma plugin and the command-line tool talk to that server, not to us, and we have no access to it.",
      "Whoever runs the server decides who gets in, how long data is kept and how it's protected, and is responsible for it under data protection law.",
      "The server keeps technical records of how CoDesignFlo performs (what failed, how long steps took, which versions ran). They stay on that server and aren't sent to us. A developer can turn them off for the command-line tool (<code>CODESIGNFLO_TELEMETRY=off</code>).",
      "Emails a team's server sends load the CoDesignFlo logo from codesignflo.com, so our hosting provider sees the reader's IP address if their email program loads images.",
      "Downloading the software is between you and where you get it (GitHub, npm), under their own privacy policies.",
    ])}
    <h2>3. What this website collects</h2>
    ${list([
      "<b>Visits (only with your consent):</b> a count of page views by Vercel Web Analytics and ship-or-die.com, see section 6.",
      "<b>The chat assistant</b> on the home page, which answers questions about CoDesignFlo: when the page loads, the assistant's script and settings come from orkestralai.com (OrkestralAI's own website), which sees your IP address and the page's address. Only if you open the chat: a random visitor identifier the chat window keeps on orkestralai.com, and the messages you write and the answers. The answers are generated by an AI model that Ollama runs in its cloud, so your messages are sent to Ollama for that. Don't write personal or confidential information in it.",
      "<b>Emails you send us:</b> your address and what you write.",
      "<b>Technical information:</b> what our hosting provider logs when you open a page (IP address, browser, time), kept for a short time for security.",
    ])}
    <p>The website has no accounts and sells nothing.</p>
    <h2>4. Why we use it, and on what legal basis</h2>
    ${list([
      "<b>To show you the website and keep it secure</b> (hosting logs): our legitimate interest in a secure, reliable website, Art. 6(1)(f) GDPR.",
      "<b>To answer your questions, by email or in the chat assistant</b>: our legitimate interest in answering questions about CoDesignFlo, Art. 6(1)(f) GDPR. The chat's visitor identifier is stored only once you open the chat, because the chat you asked for needs it (§ 25(2) no. 2 TDDDG).",
      "<b>To count website visits</b>: your consent, Art. 6(1)(a) GDPR, which you can withdraw at any time (\"Cookie settings\" in the footer).",
    ])}
    <h2>5. Who receives it</h2>
    ${list([
      "<b>Vercel</b>, which hosts the website for us under a data processing agreement, and counts visits if you allow it.",
      "<b>ship-or-die.com</b>, only if you allow visit counting.",
      "<b>Product Hunt</b> (producthunt.com), <b>SaaS Hunt</b> (saashunt.site), <b>CuratedAIBox</b> (curatedaibox.com) and <b>Findly.tools</b> (findly.tools): their badges above the footer load their images from their servers, which receive your IP address and the address of the page you're on.",
      "<b>Ollama</b> (Ollama, Inc., United States), only if you write in the chat assistant: your messages and the conversation so far, to generate the answers.",
      "<b>Google</b> (Google Workspace), if you write us an email.",
      "Authorities or others where the law requires it, or to protect our rights, or in connection with a merger, acquisition or sale of assets.",
    ])}
    <p>We don't sell your information. Some providers process data outside the European Economic Area, in particular in the United States. Where they do, transfers rely on the EU–US Data Privacy Framework or on the European Commission's Standard Contractual Clauses.</p>
    <h2>6. Cookies, browser storage and visit counting</h2>
    <p>codesignflo.com sets no cookies. It keeps your choice about visit counting in your browser's storage. The fonts are served from codesignflo.com itself. Four images are not: the Product Hunt, SaaS Hunt, CuratedAIBox and Findly.tools badges above the footer (any cookies they set are under their own policies). With your consent, the website also counts page views with Vercel Web Analytics and ship-or-die.com (no cookies, no identifiers; they receive the page, the referring site and campaign tags, and see your IP address). See <a href="/cookies">Cookies and storage</a> for every item, and change your choice any time with <a href="/cookies" data-consent-open>Cookie settings</a>.</p>
    <h2>7. If you had an account on codesignflo.com</h2>
    <p>Until December 2026 codesignflo.com also hosted projects, with accounts. That service is closed, and nobody can sign in to it. What it stored (accounts, projects, designs and their history) is still held in its database, with Supabase in Ireland, and isn't used for anything any more. Write to ${mail} to get a copy of your data or to have it deleted.</p>
    <h2>8. How long we keep it</h2>
    ${list([
      "Visit counts: as aggregate numbers, without identifiers.",
      "Chat assistant conversations and their visitor identifier: 90 days, then deleted. Write to us to have yours deleted sooner.",
      "Emails: as long as we need them to answer you, and as long as the law requires.",
      "Hosting logs: as briefly as our provider allows, usually days to weeks.",
    ])}
    <h2>9. Your rights</h2>
    <p>You have the right to access your personal data, to have it corrected or deleted, to restrict its processing, to receive it in a portable format, and to object to processing based on our legitimate interests. Where we rely on your consent, you can withdraw it at any time without affecting what was done before. To exercise your rights, write to ${mail}. You can also complain to a data protection supervisory authority, for example the Berlin Commissioner for Data Protection and Freedom of Information. For data on a team's own CoDesignFlo server, ask whoever runs it.</p>
    <h2>10. Changes to this policy</h2>
    <p>We may update this policy to reflect changes in the website or for legal reasons. The updated policy is posted here with its date.</p>
    <h2>11. Contact</h2>
    <p>For questions or requests about this policy or your information: ${mail}.</p>`,
  );
}

function cookies(): string {
  const row = (name: string, where: string, what: string, how: string, kind: string) =>
    `<tr><td><code>${name}</code></td><td>${where}</td><td>${what}</td><td>${how}</td><td>${kind}</td></tr>`;
  return page(
    "Legal",
    "Cookies and",
    "storage",
    `<p class="lp-muted">${UPDATED}</p>
    <p><b>codesignflo.com sets no cookies.</b> The website keeps your choice about visit counting in your browser's local storage, loads its fonts from codesignflo.com itself, and counts visits only if you allow it. The chat assistant on the home page stores something only once you open it. Here is everything, and you can change your choice any time: <a href="/cookies" data-consent-open>Cookie settings</a>.</p>
    <h2>Stored in your browser</h2>
    <div class="lp-table"><table><tr><th>Name</th><th>Where</th><th>What for</th><th>How long</th><th>Type</th></tr>
    ${row("cdf.consent", "Local storage, codesignflo.com", "Remembers your choice about visit counting", "Until you change it or clear your browser", "Strictly necessary")}
    </table></div>
    <h2>Only with your consent</h2>
    <div class="lp-table"><table><tr><th>Service</th><th>What it does</th><th>What it receives</th><th>Stores</th></tr>
    <tr><td>Vercel Web Analytics (Vercel, our hosting provider), from codesignflo.com itself</td><td>Counts page views</td><td>The page, the referring site, campaign tags (utm), your browser, device type and country, and your IP address, which it doesn't store: it tells visitors apart within a day by a hash that changes every day</td><td>Nothing: no cookies, no identifiers</td></tr>
    <tr><td>ship-or-die.com</td><td>Counts page views (a startup competition's traffic check)</td><td>The page, the referring site, campaign tags (utm), and your IP address</td><td>Nothing: no cookies, no identifiers. It also skips browsers that send Global Privacy Control.</td></tr>
    </table></div>
    <h2>Only when you open the chat</h2>
    <div class="lp-table"><table><tr><th>Service</th><th>What it does</th><th>What it receives</th><th>Stores</th></tr>
    <tr><td>orkestralai.com (OrkestralAI, who run CoDesignFlo)</td><td>The chat assistant on the home page, answering questions about CoDesignFlo with an AI model that Ollama runs in its cloud. Its script and settings load with the home page.</td><td>On page load: your IP address and the page's address. In the chat: your messages, which are sent to Ollama (United States) to generate the answers and kept for 90 days.</td><td>Nothing until you open the chat. Then a random visitor identifier, in local storage and IndexedDB on orkestralai.com, until you clear your browser (strictly necessary for the chat you opened).</td></tr>
    </table></div>
    <h2>Elsewhere</h2>
    ${list([
      "<b>The Product Hunt, SaaS Hunt, CuratedAIBox and Findly.tools badges</b> above the footer load from producthunt.com, saashunt.site, curatedaibox.com and findly.tools, which receive your IP address and the page's address; any cookies they set are under their own policies.",
      "<b>Your team's own CoDesignFlo server</b> keeps your sign-in in your browser's local storage at its own address.",
      "<b>The Figma plugin</b> keeps your sign-in to that server in Figma's plugin storage on your device.",
      "<b>The command-line tool</b> keeps your sign-in to that server in a file in your home folder.",
    ])}
    <p>More in the <a href="/privacy">privacy policy</a>.</p>`,
  );
}

function terms(): string {
  return page(
    "Legal",
    "Terms and",
    "Conditions",
    `<p class="lp-muted">${UPDATED}</p>
    <p>These terms cover the website codesignflo.com, run by OrkestralAI, and say how they relate to the open-source CoDesignFlo software: the Figma plugin, the command-line tool and the server.</p>
    <h2>1. The website</h2>
    <p>The website describes CoDesignFlo and documents it. It's free to use, has no accounts and hosts no projects.</p>
    <h2>2. The software</h2>
    ${list([
      "CoDesignFlo is software your team runs on its own server. There's nothing to buy: no plans, seats or limits.",
      `Your use of it is governed by the licences in <a href="${REPO_URL}" target="_blank" rel="noopener">its repository</a>, not by these terms. The Figma plugin, the command-line tool and the core engine are under the MIT licence. The server and its setup are under the Functional Source License (FSL-1.1-ALv2): free for your own use, not for offering a competing service, and Apache 2.0 two years after each release.`,
      "You run your server yourself: its security, backups, updates, users and the data on it are up to you.",
      "Your code, designs and content stay yours. The software sends none of them to us.",
    ])}
    <h2>3. Fair use of the website</h2>
    <p>You must not use the website or its chat assistant for anything unlawful, harmful or abusive, or try to disrupt them. The chat assistant's answers are generated by AI and can be wrong: check the docs before relying on them.</p>
    <h2>4. Intellectual property</h2>
    <p>The website's content and the CoDesignFlo name and logo belong to OrkestralAI or its licensors. The software's licences say what you may do with the code; they don't cover the name and logo.</p>
    <h2>5. Privacy</h2>
    <p>Our <a href="/privacy">privacy policy</a> explains what the website collects, and what happens with data left from the hosted service, which is closed.</p>
    <h2>6. Liability</h2>
    <p>The website and the software are provided "as is", without a guarantee that they are error-free or that Live will match your app exactly. We are liable without limit for intent and gross negligence, for injury to life, body or health, and where the law makes liability mandatory. Otherwise, to the extent the law allows, OrkestralAI isn't liable for damages arising from the free use of the website.</p>
    <h2>7. Third-party services</h2>
    <p>CoDesignFlo works with third-party services such as Figma, GitHub and coding agents. We are not responsible for their content, policies or practices.</p>
    <h2>8. Changes to these terms</h2>
    <p>We may update these terms. Changes are posted on this page with the updated date.</p>
    <h2>9. Contact</h2>
    <p>For questions about these terms: ${mail}.</p>`,
  );
}

/** How to report a vulnerability, and what we do with a report (the internal side: docs/SECURITY.md). */
function security(): string {
  return page(
    "Security",
    "Report a",
    "vulnerability",
    `<p class="lp-muted">${UPDATED}</p>
    <p>We want CoDesignFlo to be safe for the designers and developers who trust it with their work. If you think you've found a security vulnerability in the Figma plugin, the command-line tool (npm <code>@codesignflo/cli</code>), the server or this website, please tell us. We'll work with you to understand it and fix it quickly.</p>
    <h2>How to report</h2>
    ${list([
      `Email ${mail} with "Security" in the subject.`,
      "Describe the issue, the steps to reproduce it, what an attacker could do with it, and the versions or addresses involved. A proof of concept helps.",
      "Please don't share the issue publicly until we've fixed it and agreed a date with you.",
    ])}
    <h2>What happens next</h2>
    ${list([
      "We confirm we've received your report within 3 business days.",
      "We assess it and tell you what we found within 10 business days.",
      "We aim to fix critical issues within 7 days, high within 30 days, and others within 90 days, and we keep you updated until it's fixed.",
      "With your permission, we thank you by name when we announce the fix. We don't run a paid bug bounty.",
    ])}
    <h2>In scope</h2>
    ${list([
      "The CoDesignFlo server teams run themselves: its web app, sign-in and approval pages, API and MCP server, and how it stores projects, proposals and accounts",
      "The CoDesignFlo Figma plugin and the command-line tool, including its local connection to the plugin",
      "This website, codesignflo.com",
    ])}
    <h2>Please don't</h2>
    ${list([
      "Test on someone else's server: run your own, and stop and tell us if you reach someone else's data.",
      "Degrade this website (denial of service, load testing).",
      "Use social engineering, phishing or physical attacks against us or our users.",
      "Report issues in Figma, GitHub, Supabase or Vercel themselves: please report those to them.",
    ])}
    <p>Low-impact findings without a demonstrated security consequence (missing best-practice headers on static pages, rate limits on harmless endpoints, self-XSS, clickjacking on pages with no sensitive action) are out of scope.</p>
    <h2>Safe harbor</h2>
    <p>If you act in good faith and follow this policy, we consider your research authorized, we won't take legal action against you or ask anyone else to, and we'll work with you to resolve the issue. If in doubt, ask us first at ${mail}.</p>
    <h2>If your data is affected</h2>
    <p>If a vulnerability exposed personal data, we notify the competent data protection authority within 72 hours of becoming aware of it, as the GDPR requires, and we tell the people affected without undue delay when the risk to them is high.</p>`,
  );
}

function impressum(): string {
  return page(
    "Legal",
    "",
    "Impressum",
    `<p>Legal Disclosure / Anbieterkennzeichnung gemäß § 5 DDG</p>
    <h2>Responsible for this website</h2>
    <p><b>OrkestralAI UG (haftungsbeschränkt)</b><br>c/o Red Tape Translation UG (haftungsbeschränkt)<br>Berliner Straße 69, 13189 Berlin, Germany</p>
    <h2>Contact</h2>
    <p>E-Mail: ${mail}</p>
    <h2>VAT ID</h2>
    <p>VAT identification number according to § 27 a Umsatzsteuergesetz:<br>DE462549582</p>
    <h2>Disclaimer</h2>
    ${list([
      "Despite careful content control, we assume no liability for the content of external links. The operators of the linked pages are solely responsible for their content.",
      "The content of this website was created with great care. However, we cannot guarantee the accuracy, completeness, or timeliness of the content.",
    ])}
    <h2>Copyright</h2>
    <p>All content and works on these pages created by the site operators are subject to German copyright law. Duplication, processing, distribution, or any form of commercialization of such material beyond the scope of the copyright law shall require the prior written consent of its respective author or creator.</p>`,
  );
}

/** A legal page with the landing page's header and footer. */
export function legalHtml(which: LegalPage): string {
  const body = which === "privacy" ? privacy() : which === "terms" ? terms() : which === "cookies" ? cookies() : which === "security" ? security() : impressum();
  return `<div class="lp">
  ${siteHeaderHtml()}
  ${body}
  ${footerHtml()}
</div>`;
}
