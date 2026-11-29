import type { ComponentState } from "@codesignflo/core";
import { describe, expect, it } from "vitest";
import { isComponentFile, readySince, sameComponent, scopeLines } from "./scope.js";

const state = (component: string, state: ComponentState["state"], readyAt = "2026-11-29T10:00:00Z"): ComponentState => ({
  component,
  state,
  unseen: false,
  conflict: false,
  claim: state === "ready_for_dev" || state === "design_new" ? { id: `c-${component}`, by: "gina", baselineGen: "g1" } : undefined,
  history: [
    { at: "2026-11-01T09:00:00Z", event: "claim", from: "in_sync", to: "in_design" },
    { at: readyAt, event: "ready", from: "in_design", to: state },
  ],
  warnings: [],
});

const files: Record<string, string[]> = {
  button: ["src/components/Button.tsx", "src/components/Button.stories.tsx"],
  card: ["src/components/Card/Card.tsx", "src/components/Card/Card.stories.tsx"],
  "pages.pricing": ["src/pages/Pricing.tsx"],
};
const run = (states: ComponentState[], added: string[], seen: string[] = []) =>
  scopeLines({
    states,
    filesOf: (k) => files[k] ?? [],
    addedSince: (since) => {
      seen.push(since);
      return added;
    },
  });

describe("scope: new component files while the designer's proposals are being built", () => {
  it("a new component beside the pinned one in a shared folder is reported, with what the proposal pins", () => {
    const seen: string[] = [];
    const lines = run([state("button", "ready_for_dev")], ["src/components/ButtonPrimary.tsx"], seen);
    expect(seen).toEqual(["2026-11-29T10:00:00Z"]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(
      /^! new component file while building button: src\/components\/ButtonPrimary\.tsx — the proposal pins src\/components\/Button\.tsx/,
    );
    expect(lines[0]).toMatch(/Extend those instead .* \(code to change\)/);
  });

  it("the component's own files and its own folder are in scope; stories, tests and styles aren't components", () => {
    expect(
      run(
        [state("button", "ready_for_dev"), state("card", "ready_for_dev")],
        [
          "src/components/Button.module.css",
          "src/components/Button.helpers.tsx",
          "src/components/Card/CardBadge.tsx",
          "src/components/Other.stories.tsx",
          "src/components/__tests__/Thing.tsx",
          "src/theme.ts",
        ],
      ),
    ).toEqual([]);
  });

  it("files of a component the designer designed from scratch are expected; nothing is said when nothing is being built", () => {
    files["promo-banner"] = ["src/components/PromoBanner.tsx"];
    expect(run([state("button", "ready_for_dev"), state("promo-banner", "design_new")], ["src/components/PromoBanner.tsx"])).toEqual([]);
    expect(run([state("button", "in_sync")], ["src/components/ButtonPrimary.tsx"])).toEqual([]);
    expect(run([state("unknown", "ready_for_dev")], ["src/components/ButtonPrimary.tsx"])).toEqual([]);
  });

  it("several proposals: one line, looking back to the earliest hand-off", () => {
    const seen: string[] = [];
    const lines = run(
      [state("button", "ready_for_dev", "2026-11-29T10:00:00Z"), state("pages.pricing", "ready_for_dev", "2026-11-28T08:00:00Z")],
      ["src/components/PlanCard.tsx", "src/components/PlanCardAlt.tsx"],
      seen,
    );
    expect(seen).toEqual(["2026-11-28T08:00:00Z"]);
    expect(lines).toEqual([
      expect.stringMatching(
        /^! new component files while building button, pages\.pricing: .*PlanCard\.tsx, .*PlanCardAlt\.tsx — the proposals pin /,
      ),
    ]);
  });

  it("helpers", () => {
    expect(isComponentFile("a/B.tsx")).toBe(true);
    expect(isComponentFile("a/B.stories.tsx")).toBe(false);
    expect(isComponentFile("a/b.ts")).toBe(false);
    expect(sameComponent("src/Button.tsx", "src/Button.module.css")).toBe(true);
    expect(sameComponent("src/Button.tsx", "src/ButtonPrimary.tsx")).toBe(false);
    expect(sameComponent("src/Card/Card.tsx", "src/Card/parts/Row.tsx")).toBe(true);
    expect(sameComponent("src/ui/Card.tsx", "src/ui/Row.tsx")).toBe(false);
    expect(readySince(state("button", "in_sync"))).toBeNull();
  });
});
