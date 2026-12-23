// Every path the MCP's handler answers is one the server hands to it (PATHS in server/routes.mjs), and codesignflo.com
// says the service there is closed at the same paths: a route left out answered 404 in production once
// (/api/plugin, the plugin's update check, in 0.5.1).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PATHS } from "../server/routes.mjs";

describe("routes", () => {
  it("every path in the handler is in PATHS", () => {
    const server = readFileSync(join(import.meta.dirname, "../mcp/server.ts"), "utf8");
    const routes = [...new Set([...server.matchAll(/path === "\/([^"]+)"/g)].map((m) => m[1]!))];
    expect(routes.length).toBeGreaterThan(5);
    expect(routes.filter((r) => !PATHS.includes(r))).toEqual([]);
  });
});
