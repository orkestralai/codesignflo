// Local development server, on http://localhost:3317: a CoDesignFlo server's web app, with /config.json from
// `supabase status`. `node web/dev.mjs site`: codesignflo.com instead (no service needed).
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { buildApp, buildSite } from "./build.mjs";

const site = process.argv[2] === "site";
let config = "";
if (!site) {
  const status = execSync("supabase status -o env", { cwd: new URL("..", import.meta.url).pathname, encoding: "utf8" });
  const get = (k) => new RegExp(`^${k}="?([^"\\n]+)`, "m").exec(status)?.[1];
  // The local MCP (mcp/dev.ts): the sign-in page asks it about a coding agent's request.
  const mcpUrl = `http://localhost:${process.env.MCP_PORT ?? 3318}/mcp`;
  config = JSON.stringify({ mode: "selfhost", url: get("API_URL").replace("127.0.0.1", "localhost"), anon: get("ANON_KEY"), mcpUrl });
}
const dist = await (site ? buildSite() : buildApp());
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "application/xml", ".webmanifest": "application/manifest+json", ".css": "text/css", ".woff2": "font/woff2" };
const port = Number(process.env.PORT ?? 3317);
createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  if (path === "/config.json" && config) return void res.writeHead(200, { "content-type": "application/json" }).end(config);
  const file = join(dist, path === "/" ? "index.html" : path);
  if (!file.startsWith(dist) || !existsSync(file))
    return void res.writeHead(200, { "content-type": "text/html" }).end(readFileSync(join(dist, "index.html")));
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
}).listen(port, () => console.log(`${site ? "website" : "web app"} on http://localhost:${port}`)); // all interfaces: localhost may be ::1
