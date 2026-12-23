// What codesignflo.com stores and loads, and the visitor's choice. It sets no cookies and has no accounts. The one
// optional thing is visit counting (Vercel Web Analytics and ship-or-die.com's counter: no cookies, no identifiers),
// only after "Allow". The choice is kept in this browser (cdf.consent) and can be changed any time from "Cookie
// settings" in the footer.
//
// The counter is someone else's script, so it runs only on the landing page, pinned to the exact file reviewed
// (Subresource Integrity: the browser refuses it if it changes; it's served with CORS, which SRI needs).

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

/** Only on the public website (not local development). */
const counted = () => location.hostname === "codesignflo.com" || location.hostname === "www.codesignflo.com";

/** Which view the page shows: the landing page or another page (docs, legal). */
export type CounterView = "landing" | "public";
let view: CounterView = "public";

let loaded = false;
/** The choice made on this page (it holds even where storage is blocked). */
let chosen: boolean | null = null;
function loadCounter() {
  if (loaded || !counted() || view !== "landing" || !(chosen ?? read()?.analytics)) return;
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
 * the website and serve this script from codesignflo.com itself (/_vercel/insights). The routes are in the hash
 * (#/docs/…): each view is sent as its own path, with only the campaign tags (utm_…, ref) of the address.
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
function loadVercel() {
  if (vercel || !counted() || !(chosen ?? read()?.analytics)) return;
  vercel = true;
  inject({
    mode: "production",
    disableAutoTrack: true,
    beforeSend: (e) => ({ ...e, url: campaignUrl() }),
  });
  countView();
}
/** A page view (each route() call). */
function countView() {
  if (vercel) pageview({ path: viewPath(), route: viewPath() });
}

/** What earlier versions of the site kept here for accounts (where a visitor came from, a code): removed. */
function forgetOld() {
  try {
    for (const k of ["cdf.source", "cdf.ref"]) localStorage.removeItem(k);
  } catch {
    // storage blocked: nothing kept
  }
}

/**
 * The chat assistant on the landing page (OrkestralAI's embed, answering questions about CoDesignFlo). Someone
 * else's script like the counter, so on the landing page only. Not pinned by integrity: the embed changes with the
 * bot. Needs no consent: on load it stores nothing (the script and its settings only); the chat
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
  if (chatbot || view !== "landing") return;
  chatbot = true;
  const s = document.createElement("script");
  s.src = CHATBOT.src!;
  s.async = true;
  s.referrerPolicy = "origin";
  for (const [k, v] of Object.entries(CHATBOT)) if (k !== "src") s.dataset[k] = v;
  document.body.append(s);
}

/** The page tells which view it shows; the counter and the chat load on the landing page only. */
export function countPage(v: CounterView) {
  view = v;
  countView();
  if (v !== "landing") return;
  loadCounter();
  loadChatbot();
}

function banner(): HTMLElement {
  const el = document.createElement("div");
  el.className = "consent";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Cookies and privacy");
  el.innerHTML = `<p><b>No cookies.</b> With your OK, we count visits anonymously, with the site that sent you. <a href="/cookies">Details</a></p>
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
      } else if (before?.analytics && (loaded || vercel)) location.reload(); // withdrawn after it ran: gone from this page too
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
  forgetOld();
  if (!read()) openConsent();
  loadVercel();
  // "Cookie settings" links anywhere on the page.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest("[data-consent-open]");
    if (!a) return;
    e.preventDefault();
    openConsent();
  });
  // "Chat with support" opens the chat assistant; where it isn't loaded, the link's email instead.
  document.addEventListener("click", (e) => {
    if (!(e.target as HTMLElement).closest("[data-chat]")) return;
    const chat = (window as { OrkestralAIEmbed?: { open?: () => void } }).OrkestralAIEmbed;
    if (!chat?.open) return;
    e.preventDefault();
    chat.open();
  });
}
