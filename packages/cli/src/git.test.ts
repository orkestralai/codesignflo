import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addedFilesSince, parseTrailers } from "./git.js";

const rec = (commit: string, body: string) => `${commit}\x1f${body}\x1e`;

describe("CoDesignFlo trailers", () => {
  it("found in git's trailer block", () => {
    const log = rec("a1", "Apply\n\nCoDesignFlo: badge claim=c1 items=C1,C2\nCo-Authored-By: X <x@y>\n");
    expect(parseTrailers(log)).toEqual([{ commit: "a1", component: "badge", claim: "c1", items: ["C1", "C2"] }]);
  });
  it("found in its own paragraph before another trailer paragraph", () => {
    const log = rec("b2", "Apply\n\nCoDesignFlo: badge claim=c1 items=C1\n\nCo-Authored-By: X <x@y>\n");
    expect(parseTrailers(log).map((t) => t.claim)).toEqual(["c1"]);
  });
  it("ignores mentions inside prose", () => {
    expect(parseTrailers(rec("c3", "Docs: explain the CoDesignFlo: trailer format\n"))).toEqual([]);
  });
});

describe("files added since a moment", () => {
  it("committed after it, staged or untracked, relative to the app's folder; older and CoDesignFlo's own files aren't", () => {
    const repo = mkdtempSync(join(tmpdir(), "cdf-added-"));
    const g = (...a: string[]) => execFileSync("git", a, { cwd: repo, stdio: "ignore" });
    const put = (f: string) => {
      mkdirSync(join(repo, f, ".."), { recursive: true });
      writeFileSync(join(repo, f), "x");
    };
    const here = process.cwd();
    try {
      g("init", "-q");
      g("config", "user.email", "t@example.test");
      g("config", "user.name", "t");
      put("app/src/Old.tsx");
      g("add", "-A");
      // An old commit ("since" reads the committer date).
      execFileSync("git", ["commit", "-q", "-m", "old"], {
        cwd: repo,
        stdio: "ignore",
        env: { ...process.env, GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z" },
      });
      put("app/src/Committed.tsx");
      put("other/Elsewhere.tsx");
      g("add", "-A");
      g("commit", "-q", "-m", "new");
      put("app/src/Staged.tsx");
      g("add", "app/src/Staged.tsx");
      put("app/src/Untracked.tsx");
      put("app/.codesignflo/registry.json");
      process.chdir(join(repo, "app"));
      expect(addedFilesSince("2026-06-01T00:00:00Z")).toEqual(["src/Committed.tsx", "src/Staged.tsx", "src/Untracked.tsx"]);
    } finally {
      process.chdir(here);
      rmSync(repo, { recursive: true, force: true });
    }
  });
});
