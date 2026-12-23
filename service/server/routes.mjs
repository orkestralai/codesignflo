// The paths the MCP answers and the headers every response carries: the server's (index.ts), and codesignflo.com's
// (scripts/vercel-build.mjs: the same headers, and what used to be the hosted service at those paths).

/** Every path the MCP server answers (OAuth discovery is asked for with and without the resource's path). */
export const PATHS = [
  "mcp",
  "register",
  "authorize",
  "token",
  "install-code",
  "ticket",
  "api/notify",
  "api/demo/start",
  "api/demo/quit",
  "api/demo/tick",
  "api/mcp-request",
  "api/plugin",
  ".well-known/oauth-protected-resource",
  ".well-known/oauth-protected-resource/mcp",
  ".well-known/oauth-authorization-server",
  ".well-known/oauth-authorization-server/mcp",
  ".well-known/openid-configuration",
  ".well-known/openid-configuration/mcp",
];

/**
 * No page of ours inside someone else's frame (clickjacking the Approve and Connect buttons), no content-type
 * guessing, no full addresses (?code=, ?mcp=) sent to other sites, no camera, microphone or location. CORS stays as
 * the MCP sets it (the Figma plugin calls from a null origin).
 */
export const SECURITY_HEADERS = {
  "x-frame-options": "DENY",
  "content-security-policy": "frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
