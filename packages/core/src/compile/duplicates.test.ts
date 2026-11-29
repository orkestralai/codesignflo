import { describe, expect, it } from "vitest";
import { fixture, fixtureDir } from "../test-fixtures.js";
import { compile, type Registry, type SpecNode, tokenNames } from "./compile.js";
import { duplicateLine, duplicates } from "./duplicates.js";
import type { IRStory } from "./ir.js";

const registry = fixture<Registry & { screens: Record<string, string> }>("s4/registry.json");
const irs = new Map(
  fixtureDir("s4/ir").map((f) => {
    const ir = fixture<IRStory>(`s4/ir/${f}`);
    return [ir.story, ir] as const;
  }),
);
const sets = compile(registry, irs, tokenNames(fixture("s4/tokens.json")));
const set = (k: string) => sets.find((s) => s.k === k)!;

/** The same component under another key, with other names and other text (other widths too). */
const copyOf = (n: SpecNode, k: string, root = true): SpecNode => ({
  ...n,
  k: root ? k : `${k}/${n.k}`,
  name: `Copy ${n.name}`,
  props: {
    ...n.props,
    ...(n.type === "TEXT" ? { characters: "Other words here" } : {}),
    ...(typeof n.props.width === "number" ? { width: (n.props.width as number) + 31 } : {}),
  },
  children: n.children?.map((c) => copyOf(c, k, false)),
});

describe("duplicates: new components that draw what an existing one draws", () => {
  it("distinct components aren't reported, even all compared as new", () => {
    expect(
      duplicates(
        sets,
        sets.map((s) => s.k),
      ),
    ).toEqual([]);
  });

  it("a copy with other names, text and widths is reported against the original", () => {
    const copy = copyOf(set("button"), "button-primary-new");
    const found = duplicates([...sets, copy], ["button-primary-new"]);
    expect(found).toEqual([{ key: "button-primary-new", like: "button", score: 1, kind: "copy" }]);
    expect(duplicateLine(found[0]!)).toMatch(/button-primary-new draws the same as button \(100% alike\): reuse or extend button/);
  });

  it("a copy with a changed padding is still reported; only new components are checked", () => {
    const copy = copyOf(set("card.product"), "card.offer");
    copy.children![0]!.props = { ...copy.children![0]!.props, paddingLeft: 99 };
    const found = duplicates([...sets, copy], ["card.offer"]);
    expect(found[0]).toMatchObject({ key: "card.offer", like: "card.product", kind: "copy" });
    expect(found[0]!.score).toBeGreaterThanOrEqual(0.8);
    expect(duplicates([...sets, copy], [])).toEqual([]);
  });

  it("a component whose only content is an instance of another is a wrapper of it", () => {
    const main = set("button").children![0]!;
    const wrapper: SpecNode = {
      k: "cta",
      type: "COMPONENT_SET",
      name: "Cta",
      props: {},
      children: [
        {
          k: "cta/default",
          type: "COMPONENT",
          name: "default",
          props: { layoutMode: "HORIZONTAL" },
          children: [{ k: "cta/default/button", type: "INSTANCE", name: "Button", props: {}, instance: { mainK: main.k, overrides: [] } }],
        },
      ],
    };
    const found = duplicates([...sets, wrapper], ["cta"]);
    expect(found).toEqual([{ key: "cta", like: "button", score: 1, kind: "wrapper" }]);
    expect(duplicateLine(found[0]!)).toMatch(/cta only wraps button: .*make it a prop \(a variant\) of button/);
  });

  it("a copy one layer deeper (a story's decorator frame around it) is still the same component", () => {
    const copy = copyOf(set("button"), "cta");
    copy.children = copy.children!.map((v) => ({
      ...v,
      props: { ...v.props, paddingTop: 24, paddingLeft: 24, fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 } }] },
      children: [{ ...v, k: `${v.k}/decorated`, type: "FRAME" as const, props: { ...v.props, layoutSizingHorizontal: "FILL" } }],
    }));
    expect(duplicates([...sets, copy], ["cta"])[0]).toMatchObject({ key: "cta", like: "button", kind: "copy" });
  });

  it("icons match whatever class names their SVG carries; an existing component is preferred to another new one", () => {
    const icon = (k: string, cls: string): SpecNode => ({
      k,
      type: "COMPONENT_SET",
      name: k,
      props: {},
      children: [
        {
          k: `${k}/a`,
          type: "COMPONENT",
          name: "a",
          props: { layoutMode: "HORIZONTAL", itemSpacing: 8 },
          children: [
            { k: `${k}/a/i`, type: "SVG", name: "i", props: {}, svg: `<svg class="${cls}" viewBox="0 0 16 16"><path d="M1 1h14"/></svg>` },
            { k: `${k}/a/t`, type: "TEXT", name: "t", props: { fontSize: 14, characters: k } },
          ],
        },
      ],
    });
    const found = duplicates(
      [...sets, icon("chip", "Chip-module__i"), icon("chip-new", "ChipNew-module__i"), icon("chip-2", "x")],
      ["chip-new", "chip-2"],
    );
    expect(found).toEqual([
      { key: "chip-new", like: "chip", score: 1, kind: "copy" },
      { key: "chip-2", like: "chip", score: 1, kind: "copy" },
    ]);
  });

  it("a single layer is too simple to call a copy", () => {
    const one: SpecNode = {
      k: "dot",
      type: "COMPONENT_SET",
      name: "Dot",
      props: {},
      children: [{ k: "dot/a", type: "COMPONENT", name: "a", props: { fills: [] } }],
    };
    const two: SpecNode = { ...one, k: "dot2", children: [{ ...one.children![0]!, k: "dot2/a" }] };
    expect(duplicates([...sets, one, two], ["dot2"])).toEqual([]);
  });
});
