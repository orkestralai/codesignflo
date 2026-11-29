// Where new accounts came from: recorded once, for brand-new accounts only, in a checked format; read by admins only.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const env = (() => {
  try {
    const out = execSync("supabase status -o env", { cwd: new URL("..", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const get = (k: string) => new RegExp(`^${k}="?([^"\\n]+)`, "m").exec(out)?.[1];
    return { url: get("API_URL"), anon: get("ANON_KEY"), service: get("SERVICE_ROLE_KEY"), db: get("DB_URL") };
  } catch {
    return { url: undefined, anon: undefined, service: undefined, db: undefined };
  }
})();
const run = env.url && env.anon && env.service && env.db ? describe : describe.skip;
const RUN = Date.now().toString(36);

type Who = { db: SupabaseClient; email: string; id: string };
async function person(name: string): Promise<Who> {
  const email = `${name}-${RUN}-${Math.random().toString(36).slice(2, 6)}@example.test`;
  const db = createClient(env.url!, env.anon!, { auth: { persistSession: false } });
  const { data, error } = await db.auth.signUp({ email, password: "test-password-123" });
  if (error) throw error;
  return { db, email, id: data.user!.id };
}
const sql = (q: string) => execSync(`psql "${env.db}" -Atc "${q}"`, { encoding: "utf8" }).trim();

run("signup sources", () => {
  it("a new account records its source once, lower-cased; an old one doesn't; junk is refused", async () => {
    const a = await person("src-new");
    const rec = (who: Who, s: string, c: string | null = null) => who.db.rpc("record_signup_source", { p_source: s, p_campaign: c });
    expect((await rec(a, " ProductHunt ", "Launch")).data).toBe("recorded");
    expect((await rec(a, "hn")).data).toBe("already");
    expect(sql(`select source || '/' || campaign from signup_sources where user_id = '${a.id}'`)).toBe("producthunt/launch");

    const old = await person("src-old");
    sql(`update auth.users set created_at = now() - interval '3 days' where id = '${old.id}'`);
    expect((await rec(old, "producthunt")).data).toBe("not_new");

    const junk = await person("src-junk");
    expect((await rec(junk, "<script>")).data).toBe("invalid");
    expect((await rec(junk, "x".repeat(61))).data).toBe("invalid");
    expect((await rec(junk, "news.ycombinator.com")).data).toBe("recorded");
  });

  it("only admins read the sources, and nobody reads the table directly", async () => {
    const a = await person("src-reader");
    expect((await a.db.rpc("admin_signup_sources", { p_days: 30 })).error?.message).toMatch(/admins only/);
    expect((await a.db.from("signup_sources").select("*")).data ?? []).toEqual([]);
    const ops = createClient(env.url!, env.service!, { auth: { persistSession: false } });
    const { data, error } = await ops.rpc("admin_signup_sources", { p_days: 30 });
    expect(error).toBeNull();
    const ph = (data as { source: string; accounts: number }[]).find((r) => r.source === "producthunt");
    expect(Number(ph?.accounts)).toBeGreaterThanOrEqual(1);
  });
});
