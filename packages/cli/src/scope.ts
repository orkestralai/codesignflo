// While the designer's proposals are being built: new component files outside the files those proposals pin.
// A proposal names the component's files; an agent that adds a "ButtonPrimary.tsx" beside them instead of
// extending Button passes every visual check. Each sync says so (a warning: a new file can be right).
import { basename, dirname } from "node:path";
import type { ComponentState } from "@codesignflo/core";

/** Files that make UI: a new one is a new component (stories, tests and mocks aren't). */
const COMPONENT_FILE = /\.(tsx|jsx|vue|svelte)$/;
const NOT_A_COMPONENT = /(\.(stories|story|test|spec)\.[cm]?[jt]sx?$)|(^|\/)(__tests__|__mocks__|__fixtures__)\//;
export const isComponentFile = (path: string) => COMPONENT_FILE.test(path) && !NOT_A_COMPONENT.test(path);

/** "src/Button.module.css" → "Button": a file's name up to its first dot. */
const stem = (path: string) => basename(path).split(".")[0]!;

/**
 * Whether a file belongs to the same component as one of its files: the same name before the extensions
 * (Button.tsx, Button.module.css, Button.stories.tsx) in the same folder, or anything inside the component's
 * own folder (Button/Button.tsx → Button/Icon.tsx). A neighbour in a shared folder (ButtonPrimary.tsx beside
 * Button.tsx) isn't.
 */
export function sameComponent(pinned: string, file: string): boolean {
  const folder = dirname(pinned);
  if (file === pinned) return true;
  if (basename(folder) === stem(pinned) && file.startsWith(`${folder}/`)) return true;
  return dirname(file) === folder && stem(file) === stem(pinned);
}

/** When a proposal was handed to the developer: the last time it became ready for dev. */
export function readySince(st: ComponentState): string | null {
  for (let i = st.history.length - 1; i >= 0; i--) if (st.history[i]!.to === "ready_for_dev") return st.history[i]!.at;
  return null;
}

/**
 * The sync report's lines: for the proposals being built (ready for dev), new component files added since
 * they were handed off that sit outside every folder their files are in, and outside the files of
 * components the designer designed from scratch (those are expected to be new).
 */
export function scopeLines(p: {
  states: Iterable<ComponentState>;
  /** A component's or page's files (from the registry), relative to the app. */
  filesOf: (component: string) => string[];
  /** Files added in the app since a moment (see addedFilesSince). */
  addedSince: (since: string) => string[];
}): string[] {
  const building: { component: string; since: string; files: string[] }[] = [];
  const expected = new Set<string>();
  for (const st of p.states) {
    if (st.state === "design_new") for (const f of p.filesOf(st.component)) expected.add(f);
    if (st.state !== "ready_for_dev" || !st.claim) continue;
    const since = readySince(st);
    const files = p.filesOf(st.component);
    // Without its files the proposal pins nothing to compare with.
    if (since && files.length) building.push({ component: st.component, since, files });
  }
  if (!building.length) return [];
  const pinnedFiles = building.flatMap((b) => b.files);
  const inPinned = (f: string) => pinnedFiles.some((pinned) => sameComponent(pinned, f));
  const earliest = building.map((b) => b.since).sort()[0]!;
  const outside = p.addedSince(earliest).filter((f) => isComponentFile(f) && !expected.has(f) && !inPinned(f));
  if (!outside.length) return [];
  const pinned = [...new Set(building.flatMap((b) => b.files))];
  const names = building.map((b) => b.component).join(", ");
  return [
    `! new component file${outside.length > 1 ? "s" : ""} while building ${names}: ${outside.slice(0, 5).join(", ")}${outside.length > 5 ? ` and ${outside.length - 5} more` : ""} — the proposal${building.length > 1 ? "s pin" : " pins"} ${pinned.slice(0, 4).join(", ")}${pinned.length > 4 ? "…" : ""}. Extend those instead of adding a new component (code to change), or, if a new one is right, tell the user why (or ask_designer).`,
  ];
}
