// The admin dashboard: what happens across projects, for this server's admins (admins only; the service
// refuses everyone else). Problems grouped by signature (crashes, errors, where Live differs from the app),
// reports coding agents filed, how long each step takes, and which versions projects run.
import type { SupabaseClient } from "@supabase/supabase-js";

export const ADMIN_VIEWS = ["problems", "reports", "speed", "versions", "admins"] as const;
export type AdminView = (typeof ADMIN_VIEWS)[number];

type Summary = {
  kind: string;
  signature: string;
  source: string;
  events: number;
  projects: number;
  first_at: string;
  last_at: string;
  versions: string[];
  previous: number;
};
type Timing = { source: string; signature: string; runs: number; median_ms: number; p95_ms: number; max_ms: number };
type Event = {
  id: number;
  at: string;
  project_id: string | null;
  source: string;
  kind: string;
  signature: string;
  version: string | null;
  data: Record<string, unknown>;
  content: string | null;
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const when = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const secs = (ms: number | null) => (ms == null ? "–" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`);

/** Whether the signed-in person is one of this server's admins (the header shows the link then). */
export async function isAdmin(sb: SupabaseClient): Promise<boolean> {
  const { data } = await sb.rpc("is_admin");
  return data === true;
}

/** The dashboard's page: `view`, over the last `days`; `signature` opens one problem's events. */
export async function adminPage(sb: SupabaseClient, view: AdminView, days: number, signature?: string): Promise<string> {
  if (!(await isAdmin(sb))) return `<h1>Admin</h1><p class="muted">Only this server's admins see this page.</p>`;
  const { data: projectRows } = await sb.rpc("admin_projects");
  const names = new Map(((projectRows ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  const project = (id: string | null) => (id ? esc(names.get(id) ?? id) : '<span class="muted">no project</span>');
  const nav = `<nav class="tabs">${ADMIN_VIEWS.map(
    (v) => `<a href="#/admin/${v}?days=${days}" class="${v === view ? "on" : ""}">${v[0]!.toUpperCase()}${v.slice(1)}</a>`,
  ).join("")}<span class="grow"></span>${[7, 30, 90]
    .map((d) => `<a href="#/admin/${view}?days=${d}" class="${d === days ? "on" : ""}">${d} days</a>`)
    .join("")}</nav>`;
  const head = `<h1>Admin</h1><p class="muted">What happens in every project: structure and numbers only, and a project's content where it shares it.</p>${nav}`;

  if (signature) return head + (await problem(sb, signature, days, project));
  if (view === "admins") return head + (await adminList(sb));
  if (view === "reports") return head + (await reports(sb, days, project));
  if (view === "speed") return head + (await speed(sb, days));
  if (view === "versions") return head + (await versions(sb, days, project));
  return head + (await problems(sb, days));
}

async function problems(sb: SupabaseClient, days: number): Promise<string> {
  const { data, error } = await sb.rpc("telemetry_summary", { p_days: days });
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  const rows = ((data ?? []) as Summary[]).filter((r) => ["crash", "error", "gap"].includes(r.kind));
  if (!rows.length) return `<p class="muted">Nothing went wrong in the last ${days} days.</p>`;
  const trend = (r: Summary) =>
    !r.previous ? '<span class="tag warn">new</span>' : r.events > r.previous ? `↑ from ${r.previous}` : r.events < r.previous ? `↓ from ${r.previous}` : "same";
  const section = (kinds: string[], title: string, hint: string) => {
    const list = rows.filter((r) => kinds.includes(r.kind));
    return list.length
      ? `<div class="card"><h2>${title} <span class="count">${list.length}</span></h2><p class="muted">${hint}</p>
        <table class="table"><tr><th>Problem</th><th>Projects</th><th>Events</th><th>Trend</th><th>Versions</th><th>Last</th></tr>
        ${list
          .map(
            (r) => `<tr><td><span class="tag">${esc(r.source)}</span> <a href="#/admin/problems?days=${days}&sig=${encodeURIComponent(r.signature)}">${esc(r.signature)}</a></td>
              <td>${r.projects}</td><td>${r.events}</td><td>${trend(r)}</td><td>${esc(r.versions.join(", "))}</td><td class="muted">${when(r.last_at)}</td></tr>`,
          )
          .join("")}</table></div>`
      : "";
  };
  return (
    section(["crash"], "Crashes", "A command or the plugin stopped: fix first.") +
    section(["error"], "Errors", "Something couldn't be done (a page not updated, pictures not downloaded, a tool that failed).") +
    section(["gap"], "Where Live differs from the app", "CoDesignFlo/Figma gaps, by kind: the page reader's to-do list, most projects first.")
  );
}

async function problem(sb: SupabaseClient, signature: string, days: number, project: (id: string | null) => string): Promise<string> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await sb
    .from("telemetry")
    .select("id, at, project_id, source, kind, signature, version, data, content")
    .eq("signature", signature)
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(100);
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  const events = (data ?? []) as Event[];
  return `<div class="card"><h2>${esc(signature)}</h2><p class="muted">${events.length} event(s) in the last ${days} days (the latest 100).</p>
    <table class="table"><tr><th>When</th><th>Project</th><th>Version</th><th>Details</th></tr>${(
      await Promise.all(
        events.map(
          async (e) =>
            `<tr><td class="muted">${when(e.at)}</td><td>${project(e.project_id)}</td><td>${esc(e.version ?? "")}</td>
            <td><code>${esc(JSON.stringify(e.data))}</code>${await contentLink(sb, e.content)}</td></tr>`,
        ),
      )
    ).join("")}</table></div>`;
}

async function reports(sb: SupabaseClient, days: number, project: (id: string | null) => string): Promise<string> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await sb
    .from("telemetry")
    .select("id, at, project_id, source, kind, signature, version, data, content")
    .eq("kind", "report")
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(200);
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  const list = (data ?? []) as Event[];
  if (!list.length) return `<p class="muted">No reports in the last ${days} days.</p>`;
  return (
    await Promise.all(
      list.map(async (e) => {
        const d = e.data as { title?: string; what_happened?: string; expected?: string; page?: string; last?: unknown };
        return `<div class="card"><h2>${esc(d.title ?? e.signature)}</h2>
          <p class="muted">${when(e.at)} · ${project(e.project_id)} · CLI ${esc(e.version ?? "?")}${d.page ? ` · ${esc(d.page)}` : ""}</p>
          <pre>${esc(d.what_happened ?? "")}</pre>
          ${d.expected ? `<p><b>Expected:</b> ${esc(d.expected)}</p>` : ""}
          ${d.last ? `<p class="muted">Last sync: ${esc(JSON.stringify(d.last))}</p>` : ""}
          ${await contentLink(sb, e.content)}</div>`;
      }),
    )
  ).join("");
}

async function speed(sb: SupabaseClient, days: number): Promise<string> {
  const { data, error } = await sb.rpc("telemetry_timings", { p_days: days });
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  const rows = (data ?? []) as Timing[];
  if (!rows.length) return `<p class="muted">No timings in the last ${days} days.</p>`;
  return `<div class="card"><h2>How long each step takes</h2><p class="muted">Slowest first (by the 95th percentile).</p>
    <table class="table"><tr><th>Step</th><th>Runs</th><th>Median</th><th>95%</th><th>Slowest</th></tr>${rows
      .map(
        (r) =>
          `<tr><td><span class="tag">${esc(r.source)}</span> ${esc(r.signature)}</td><td>${r.runs}</td><td>${secs(r.median_ms)}</td><td>${secs(r.p95_ms)}</td><td>${secs(r.max_ms)}</td></tr>`,
      )
      .join("")}</table></div>`;
}

async function versions(sb: SupabaseClient, days: number, project: (id: string | null) => string): Promise<string> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await sb
    .from("telemetry")
    .select("at, project_id, source, version, data")
    // The plugin's version: from whatever it sent last.
    .eq("source", "plugin")
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(2000);
  const { data: setups } = await sb
    .from("telemetry")
    .select("at, project_id, source, version, data")
    .eq("kind", "setup")
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(2000);
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  type Row = { at: string; project_id: string | null; source: string; version: string | null; data: Record<string, unknown> };
  const latest = new Map<string, { cli?: Row; plugin?: Row }>();
  for (const r of [...((setups ?? []) as Row[]), ...((data ?? []) as Row[])]) {
    const k = r.project_id ?? "";
    const v = latest.get(k) ?? {};
    if (r.source === "cli" && !v.cli) v.cli = r;
    if (r.source === "plugin" && !v.plugin) v.plugin = r;
    latest.set(k, v);
  }
  if (!latest.size) return `<p class="muted">No syncs in the last ${days} days.</p>`;
  return `<div class="card"><h2>Versions in use</h2><p class="muted">The latest sync and Live update of each project.</p>
    <table class="table"><tr><th>Project</th><th>CLI</th><th>Browser</th><th>Pages</th><th>Plugin</th><th>Last sync</th></tr>${[...latest]
      .map(
        ([id, v]) =>
          `<tr><td>${project(id || null)}</td><td>${esc(v.cli?.version ?? "–")}</td><td>${esc((v.cli?.data.browser as string) ?? "–")}</td><td>${esc(v.cli?.data.screens ?? "–")}</td><td>${esc(v.plugin?.version ?? "–")}</td><td class="muted">${v.cli ? when(v.cli.at) : "–"}</td></tr>`,
      )
      .join("")}</table></div>`;
}

/** A link to an event's shared content (a signed address, valid an hour). */
async function contentLink(sb: SupabaseClient, path: string | null): Promise<string> {
  if (!path) return "";
  const { data } = await sb.storage.from("telemetry").createSignedUrl(path, 3600);
  return data?.signedUrl ? `<a href="${esc(data.signedUrl)}" target="_blank" rel="noopener">Shared content</a>` : "";
}

/** Who the server's admins are, and adding or removing one. */
async function adminList(sb: SupabaseClient): Promise<string> {
  const { data, error } = await sb.rpc("admin_people");
  if (error) return `<p class="err">${esc(error.message)}</p>`;
  const admins = ((data ?? []) as { email: string; admin: boolean; added_at: string | null }[]).filter((p) => p.admin);
  return `<div class="card"><h2>Admins <span class="count">${admins.length}</span></h2>
      <p class="muted">Admins see this dashboard and add other admins. Someone becomes an admin after creating their account on this server.</p>
      <div class="row"><input id="adEmail" type="email" placeholder="email"><button id="adAdd" class="primary">Add admin</button></div>
      <p id="adMsg" class="muted"></p>
      <table class="table"><tr><th>Email</th><th>Since</th><th></th></tr>${admins
        .map(
          (a) =>
            `<tr><td>${esc(a.email)}</td><td class="muted">${a.added_at ? new Date(a.added_at).toLocaleDateString() : ""}</td><td>${admins.length > 1 ? `<button class="small" data-ad-remove="${esc(a.email)}">Remove</button>` : ""}</td></tr>`,
        )
        .join("")}</table></div>`;
}

/** The admins' buttons (after the view is drawn). */
export function wireAdmins(sb: SupabaseClient, redraw: () => void) {
  const say = (t: string) => {
    const m = document.getElementById("adMsg");
    if (m) m.textContent = t;
  };
  const add = document.getElementById("adAdd");
  if (add)
    add.onclick = async () => {
      const email = (document.getElementById("adEmail") as HTMLInputElement).value.trim();
      if (!email.includes("@")) return say("Give an email address.");
      const { error } = await sb.rpc("admin_add", { p_email: email });
      if (error) return say(error.message);
      redraw();
    };
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-ad-remove]"))
    b.onclick = async () => {
      if (!confirm(`${b.dataset.adRemove} will no longer be an admin.`)) return;
      b.disabled = true;
      const { error } = await sb.rpc("admin_remove", { p_email: b.dataset.adRemove! });
      if (error) return say(error.message);
      redraw();
    };
}
