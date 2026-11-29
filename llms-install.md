# Installing CoDesignFlo's MCP server (for coding agents)

CoDesignFlo is a hosted, remote MCP server: nothing to clone, build or run locally to connect it.

- Address: `https://codesignflo.com/mcp`
- Transport: Streamable HTTP
- Sign-in: OAuth (the user signs in with GitHub or Figma in the browser; no API key)

## Add it

Cline: add to `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "codesignflo": { "type": "streamableHttp", "url": "https://codesignflo.com/mcp" }
  }
}
```

Claude Code:

```sh
claude mcp add --transport http --scope user codesignflo https://codesignflo.com/mcp
```

Other agents: any client that supports remote MCP servers over Streamable HTTP with OAuth. Per-agent steps are at https://codesignflo.com/#/connect.

## Then

1. Ask the user to sign in when the client asks (the browser opens; they continue with GitHub or Figma and approve).
2. In the user's app folder (a git repository with Storybook), follow the server's `set_up` prompt, or call `init`: it needs the repository's first commit (`git rev-list --max-parents=0 HEAD`) and the app's folder inside the repository (`git rev-parse --show-prefix`, "." at the top). Write the `.codesignflo/config.json` it returns and commit it.
3. Call `status` to check the connection.

Requirements on the user's side: Node.js 22 or newer (the `sync` tool returns an `npx` command that renders Storybook locally), a React app with Storybook, and a designer using the Figma desktop app with the CoDesignFlo plugin.
