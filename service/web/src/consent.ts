// What the website stores and loads, and the visitor's choice. CoDesignFlo sets no cookies. Strictly necessary
// storage (the sign-in session, remembered choices) needs no consent; the optional things are visit counting
// (Vercel Web Analytics and ship-or-die.com's counter, no cookies, no identifiers) and remembering where a visitor
// came from for the account they create (cdf.source), only after "Allow". The choice is kept in this browser
// (cdf.consent) and can be changed any time from "Cookie settings" in the footer.
//
// The counter is someone else's script on the origin that keeps the sign-in session, so it runs only on the
// public landing page, for someone not signed in (never on sign-in, approval, billing or project pages, nor
// with a sign-in link's ?code or ?mcp), pinned to the exact file reviewed (Subresource Integrity: the browser
// refuses it if it changes; it's served with CORS, which SRI needs). A session appearing reloads the page
// without it.

import { inject, pageview } from "@vercel/analytics";

const KEY = "cdf.consent";
const COUNTER = {
  src: "https://www.ship-or-die.com/hackathon/verify.js",
  site: "e689a8df4eb1206f445fc39dfb33b1c1f794c7ec",
  // sha384 of verify.js as reviewed on 2026-11-22 (1538 bytes). When they change it, counting stops until
  // the new file is reviewed and its hash put here.
  integrity: "sha384-5eftaEf/Zc9OU/GKwliKiY9PMLWLwxcwtlAtQdAgaTvg82WG+t+l8wwsYB5VFUP0",
};

type Choice = { analytics: boolean; at: string };

function read(): Choice | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null") as Choice | null;
    return c && typeof c.analytics === "boolean" ? c : null;
  } catch {
    return null;
  }
}

function save(analytics: boolean) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ analytics, at: new Date().toISOString() } satisfies Choice));
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}

/** Only on the public website (not the admin app, not local development). */
const counted = () => location.hostname === "codesignflo.com" || location.hostname === "www.codesignflo.com";

/** A sign-in session kept in this browser (Supabase's sb-…-auth-token). */
const signedIn = () => {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
  } catch {
    return true; // can't tell: assume so
  }
};

/** A sign-in link (the plugin's, the CLI's or a coding agent's). */
const signInLink = () => {
  const q = new URLSearchParams(location.search);
  return q.has("code") || q.has("mcp");
};

/** Which view the page shows: the landing page, another public page (docs, legal) or anything else. */
export type CounterView = "landing" | "public" | "private";
let view: CounterView = "private";

let loaded = false;
/** The choice made on this page (it holds even where storage is blocked). */
let chosen: boolean | null = null;
function loadCounter() {
  if (loaded || !counted() || view !== "landing" || signedIn() || signInLink() || !(chosen ?? read()?.analytics)) return;
  loaded = true;
  const s = document.createElement("script");
  s.defer = true;
  s.src = COUNTER.src;
  s.integrity = COUNTER.integrity;
  s.crossOrigin = "anonymous";
  s.referrerPolicy = "origin";
  s.dataset.site = COUNTER.site;
  document.head.append(s);
}

/**
 * Vercel Web Analytics: page views with the referring site and campaign tags, counted by Vercel, who already host
 * the website and serve this script from codesignflo.com itself (/_vercel/insights), so it adds no one new next to
 * the sign-in session: it loads with consent on any page and stays, and only the public pages (landing, docs,
 * legal) of someone not signed in are counted. The routes are in the hash (#/docs/…): each view is sent as its own
 * path, with only the campaign tags (utm_…, ref) of the address, never a sign-in link's ?code or ?mcp.
 */
let vercel = false;
const viewPath = () => {
  const h = location.hash.slice(1).split("#")[0] ?? "";
  return h.startsWith("/") && h.length > 1 ? h : location.pathname;
};
const campaignUrl = () => {
  const u = new URL(location.origin + viewPath());
  for (const [k, v] of new URLSearchParams(location.search)) if (/^utm_(source|medium|campaign|term|content)$/.test(k) || k === "ref") u.searchParams.set(k, v);
  return u.toString();
};
const countable = () => view !== "private" && !signedIn() && !signInLink();
function loadVercel() {
  if (vercel || !counted() || !(chosen ?? read()?.analytics)) return;
  vercel = true;
  inject({
    mode: "production",
    disableAutoTrack: true,
    beforeSend: (e) => (countable() ? { ...e, url: campaignUrl() } : null),
  });
  countView();
}
/** A page view, when the page shows a public view (each route() call). */
function countView() {
  if (vercel && countable()) pageview({ path: viewPath(), route: viewPath() });
}

/**
 * Where a visitor came from (a campaign tag, else the referring site), kept in this browser with consent until
 * they create an account, which then records it (Admin shows sign-ups by source). The first one counts.
 */
export const SOURCE_KEY = "cdf.source";
export type Source = { source: string; campaign: string | null };
function rememberSource() {
  if (!counted() || signInLink() || !(chosen ?? read()?.analytics)) return;
  try {
    if (localStorage.getItem(SOURCE_KEY)) return;
    const q = new URLSearchParams(location.search);
    const tag = (q.get("utm_source") ?? q.get("ref") ?? "").trim().toLowerCase();
    let source = tag;
    if (!source && document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (host && !host.endsWith("codesignflo.com")) source = host;
    }
    if (!source) return;
    const campaign = (q.get("utm_campaign") ?? "").trim().toLowerCase() || null;
    localStorage.setItem(SOURCE_KEY, JSON.stringify({ source: source.slice(0, 60), campaign: campaign?.slice(0, 60) ?? null } satisfies Source));
  } catch {
    // storage blocked, or an odd referrer: not remembered
  }
}
/** The source kept in this browser, if any. */
export function storedSource(): Source | null {
  try {
    const s = JSON.parse(localStorage.getItem(SOURCE_KEY) ?? "null") as Source | null;
    return s && typeof s.source === "string" ? s : null;
  } catch {
    return null;
  }
}
export function forgetSource() {
  try {
    localStorage.removeItem(SOURCE_KEY);
  } catch {
    // nothing kept anyway
  }
}

/**
 * The chat assistant on the landing page (OrkestralAI's embed, answering questions about CoDesignFlo). Someone
 * else's script like the counter, so the same rules: the public landing page only, for someone not signed in, never
 * with a sign-in link open; a session appearing reloads the page without it. Not pinned by integrity: the embed
 * changes with the bot. Needs no consent: on load it stores nothing (the script and its settings only); the chat
 * window (a lazy iframe on orkestralai.com, hidden until opened) keeps a random visitor id there once opened, which
 * the chat the visitor asked for needs. Described in the privacy policy and on /cookies.
 */
const CHATBOT: Record<string, string> = {
  src: "https://www.orkestralai.com/embed.js",
  botId: "d98c4258-5545-4e2c-b0d0-108d62540886",
  primaryColor: "#1F63CC",
  secondaryColor: "#F8FAFC",
  fontFamily: "modern",
  position: "bottom-right",
  cornerStyle: "round",
  width: "380",
  height: "560",
};
let chatbot = false;
function loadChatbot() {
  if (chatbot || view !== "landing" || signedIn() || signInLink()) return;
  chatbot = true;
  const s = document.createElement("script");
  s.src = CHATBOT.src!;
  s.async = true;
  s.referrerPolicy = "origin";
  for (const [k, v] of Object.entries(CHATBOT)) if (k !== "src") s.dataset[k] = v;
  document.body.append(s);
}

/** The page tells which view it shows; the counter and the chat load on the landing page only. */
/** Returns true when the page is reloading (someone else's script was loaded): the caller stops there. */
export function counterView(v: CounterView): boolean {
  view = v;
  countView();
  if (v === "landing") {
    loadCounter();
    loadChatbot();
  } else if (v === "private" && (loaded || chatbot)) {
    location.reload();
    return true;
  }
  return false;
}

function banner(): HTMLElement {
  const el = document.createElement("div");
  el.className = "consent";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Cookies and privacy");
  el.innerHTML = `<p><b>No cookies.</b> With your OK, we count visits anonymously and note which site sent you. <a href="/cookies">Details</a></p>
    <div class="consent-actions"><button type="button" data-consent="no">Only necessary</button><button type="button" data-consent="yes">Allow counting</button></div>`;
  for (const b of el.querySelectorAll<HTMLButtonElement>("[data-consent]"))
    b.onclick = () => {
      const yes = b.dataset.consent === "yes";
      const before = read();
      save(yes);
      chosen = yes;
      el.remove();
      if (yes) {
        loadCounter();
        loadVercel();
        rememberSource();
      } else {
        forgetSource();
        // Withdrawn after it ran: reload so it's gone from this page too.
        if (before?.analytics && (loaded || vercel)) location.reload();
      }
    };
  return el;
}

/** Shows the banner (again): first visit, or "Cookie settings". */
export function openConsent() {
  document.querySelector(".consent")?.remove();
  document.body.append(banner());
}

/** At start: apply a stored choice, or ask (on the public website). */
export function initConsent() {
  const c = read();
  if (!c && !location.hostname.startsWith("admin.")) openConsent();
  loadVercel();
  rememberSource();
  // Signed in from another tab while the counter ran here: reload without it.
  addEventListener("storage", (e) => {
    if (loaded && e.key?.startsWith("sb-")) location.reload();
  });
  // "Cookie settings" links anywhere on the page.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest("[data-consent-open]");
    if (!a) return;
    e.preventDefault();
    openConsent();
  });
  // "Chat with support" opens the chat assistant; where it isn't loaded (signed in), the link's email instead.
  document.addEventListener("click", (e) => {
    if (!(e.target as HTMLElement).closest("[data-chat]")) return;
    const chat = (window as { OrkestralAIEmbed?: { open?: () => void } }).OrkestralAIEmbed;
    if (!chat?.open) return;
    e.preventDefault();
    chat.open();
  });
}

export const CONSENT_KEY = KEY;
