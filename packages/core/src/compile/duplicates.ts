// New components that draw what an existing one already draws: an agent building a design can make a
// "ButtonPrimary" beside Button, or wrap Button in a one-off component, and every visual check still passes.
// Each sync compares the components that are new since the last one with all the others, by how they're
// drawn (layout, sizes, colours and tokens, text styles, nesting), not by names or text content.
import type { SpecNode } from "./compile.js";

export type Duplicate = {
  /** The new component. */
  key: string;
  /** The component it resembles. */
  like: string;
  /** How alike they are, 0–1 (1: drawn the same, names and text aside). */
  score: number;
  /** "copy": draws the same layers; "wrapper": its root only places the other component (an instance of it). */
  kind: "copy" | "wrapper";
};

/**
 * How alike two components must be to be reported. Measured on three apps (48 components): distinct components
 * were at most 15% alike; copies with other text, or other text and a changed padding, at least 90%.
 */
export const DUPLICATE_SCORE = 0.8;
/** A single layer (an icon, a line of text) is too simple to tell a copy from a coincidence; a button (frame + label) isn't. */
const MIN_LAYERS = 2;

/**
 * What a layer looks like, without what names it or the data it shows. Sizes are left out: a hugging layer's
 * width follows its text (a copy with other labels has other widths); how it sizes (hug, fill, fixed) stays.
 */
const LOOK_PROPS = [
  "layoutMode",
  "layoutWrap",
  "primaryAxisAlignItems",
  "counterAxisAlignItems",
  "primaryAxisSizingMode",
  "counterAxisSizingMode",
  "layoutSizingHorizontal",
  "layoutSizingVertical",
  "itemSpacing",
  "counterAxisSpacing",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "minWidth",
  "maxWidth",
  "minHeight",
  "maxHeight",
  "cornerRadius",
  "topLeftRadius",
  "topRightRadius",
  "bottomLeftRadius",
  "bottomRightRadius",
  "fills",
  "strokes",
  "strokeWeight",
  "strokeAlign",
  "effects",
  "opacity",
  "clipsContent",
  "fontName",
  "fontSize",
  "lineHeight",
  "letterSpacing",
  "textCase",
  "textDecoration",
  "textAlignHorizontal",
];

/** How a layer sits in its parent (hug or fill it, absolute): the parent's business, not the layer's look. */
const PLACEMENT = new Set(["layoutSizingHorizontal", "layoutSizingVertical", "layoutPositioning", "layoutAlign", "layoutGrow"]);

/** An SVG's drawing without the names it carries (a CSS module's class, generated ids): a copied icon matches. */
const svgShape = (svg: string) =>
  svg
    .replace(/\s(class|id)="[^"]*"/g, "")
    .replace(/url\(#[^)]*\)/g, "url(#)")
    .replace(/(href)="#[^"]*"/g, '$1="#"');

function layerLook(n: SpecNode, top: boolean): string {
  const props = Object.fromEntries(
    LOOK_PROPS.filter((p) => n.props[p] !== undefined && !(top && PLACEMENT.has(p))).map((p) => [p, n.props[p]]),
  );
  return JSON.stringify([
    // A component's root is a frame like any other (a copy's element can be the root of one, a layer in the other).
    n.type === "COMPONENT" ? "FRAME" : n.type,
    props,
    n.bind ?? null,
    n.paintBind ?? null,
    n.svg ? svgShape(n.svg) : null,
    n.instance?.mainK ?? null,
    // An instance's own colours and spacing for this use (a grey button in a card).
    n.instance?.overrides.map((o) => [o.fill ?? null, o.fillToken ?? null, o.layout ?? null]) ?? null,
  ]);
}

/** Every layer's look with its depth below `root`: a bag that ignores names, text and order among siblings. */
function looks(root: SpecNode): string[] {
  const out: string[] = [];
  const walk = (n: SpecNode, depth: number) => {
    out.push(`${depth}:${layerLook(n, depth === 0)}`);
    for (const c of n.children ?? []) walk(c, depth + 1);
  };
  walk(root, 0);
  return out;
}

/** A component's variants (a set's children), or the component itself. */
const variants = (set: SpecNode): SpecNode[] => (set.type === "COMPONENT_SET" && set.children?.length ? set.children : [set]);

/**
 * What a variant can be compared as: itself, and each layer down the chain of single children below it — a
 * story's decorator (a padded frame around the component) makes the same element a layer deeper in one
 * component than in another. Only single children: a card holding a button-like element isn't a button.
 */
function cores(v: SpecNode): string[][] {
  const out: string[][] = [];
  for (let n: SpecNode | undefined = v; n; n = n.children?.length === 1 ? n.children[0] : undefined) {
    const bag = looks(n);
    if (bag.length >= MIN_LAYERS) out.push(bag);
  }
  return out;
}

/** How alike two bags of looks are (Dice coefficient over the multisets: 1 when equal). */
function alike(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const counts = new Map<string, number>();
  for (const x of a) counts.set(x, (counts.get(x) ?? 0) + 1);
  let shared = 0;
  for (const x of b) {
    const n = counts.get(x) ?? 0;
    if (n > 0) {
      shared++;
      counts.set(x, n - 1);
    }
  }
  return (2 * shared) / (a.length + b.length);
}

/** The component a variant only places: its root holds exactly one layer, an instance of another component. */
function wrapped(v: SpecNode): string | null {
  const painted = (n: SpecNode) =>
    !!(n.props.fills as unknown[] | undefined)?.length || !!(n.props.strokes as unknown[] | undefined)?.length;
  // Down through frames that hold just one thing and draw nothing themselves (the root may style itself).
  let n = v;
  while (n.children?.length === 1) {
    const only = n.children[0]!;
    if (only.type === "INSTANCE") return only.instance?.mainK ?? null;
    if (painted(only)) return null;
    n = only;
  }
  return null;
}

/**
 * The new components (`fresh`) that look like another component in `sets`: a near-copy of its layers, or a
 * wrapper whose only content is an instance of it. Each new component is reported once, with its closest match.
 */
export function duplicates(sets: SpecNode[], fresh: Iterable<string>, min = DUPLICATE_SCORE): Duplicate[] {
  const isNew = new Set(fresh);
  const bags = new Map(sets.map((s) => [s.k, variants(s).flatMap(cores)]));
  // An instance names the main component by its own key ("button/variant=primary"): map it back to its set.
  const setOf = new Map<string, string>();
  for (const s of sets) {
    setOf.set(s.k, s.k);
    for (const c of s.children ?? []) setOf.set(c.k, s.k);
  }
  const out: Duplicate[] = [];
  for (const s of sets) {
    if (!isNew.has(s.k)) continue;
    const of = variants(s)
      .map(wrapped)
      .map((inner) => (inner ? setOf.get(inner) : undefined))
      .find((k) => k && k !== s.k);
    if (of) {
      out.push({ key: s.k, like: of, score: 1, kind: "wrapper" });
      continue;
    }
    const mine = bags.get(s.k)!;
    const closest = (others: SpecNode[]) => {
      let best: Duplicate | null = null;
      for (const other of others)
        for (const a of mine)
          for (const b of bags.get(other.k)!) {
            const score = alike(a, b);
            if (score >= min && (!best || score > best.score)) best = { key: s.k, like: other.k, score, kind: "copy" };
          }
      return best;
    };
    // Against the components that were there before; only then against the other new ones.
    const others = sets.filter((o) => o.k !== s.k);
    const best = closest(others.filter((o) => !isNew.has(o.k))) ?? closest(others.filter((o) => isNew.has(o.k)));
    if (best) out.push(best);
  }
  return out;
}

/** The sync report's line for one. */
export function duplicateLine(d: Duplicate): string {
  return d.kind === "wrapper"
    ? `! ${d.key} only wraps ${d.like}: if it's a version of ${d.like}, make it a prop (a variant) of ${d.like} instead of a new component (code to change), or say why to the user`
    : `! ${d.key} draws the same as ${d.like} (${Math.round(d.score * 100)}% alike): reuse or extend ${d.like} instead of a copy (code to change), or say why to the user`;
}
