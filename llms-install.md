# Installing CoDesignFlo's MCP server (for coding agents)

CoDesignFlo is open source and runs on the team's own server (Docker). That server is also the MCP server your client
connects to: there's no public address.

- Address: the team's server followed by `/mcp`, e.g. `https://your-server/mcp`
- Transport: Streamable HTTP
- Sign-in: OAuth (the user signs in to their own server in the browser; no API key)

## 1. The server

Ask the user whether their team already runs a CoDesignFlo server, and its address. If it does, go to step 2. If not,
it needs Docker and Node.js 22 or newer on the machine that will run it:

```sh
git clone https://github.com/orkestralai/codesignflo.git
cd codesignflo/selfhost
cp .env.example .env
node scripts/generate-keys.mjs
docker compose pull
docker compose up -d
```

Before the last command, set `PUBLIC_URL` in `.env` to the address the team will use (`http://localhost:8080` works only
on this computer). `generate-keys.mjs` prints the setup code for the first account, which becomes the admin: the user
opens `PUBLIC_URL` and creates it themselves. Everything else (HTTPS, emails, backups, updates):
https://github.com/orkestralai/codesignflo/blob/main/selfhost/GUIDE.md

## 2. Add the MCP server

Cline: add to `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "codesignflo": { "type": "streamableHttp", "url": "https://your-server/mcp" }
  }
}
```

Claude Code:

```sh
claude mcp add --transport http --scope user codesignflo https://your-server/mcp
```

Other agents: any client that supports remote MCP servers over Streamable HTTP with OAuth. The server's own "Connect
your agent" page has the steps for each.

## 3. Then

1. Connect this computer's command-line tool: `npx @codesignflo/cli connect https://your-server`, then
   `npx @codesignflo/cli login`.
2. Ask the user to sign in when the client asks (the browser opens on their server, and they approve).
3. In the user's app folder (a git repository with Storybook), follow the server's `set_up` prompt, or call `init`: it needs the repository's first commit (`git rev-list --max-parents=0 HEAD`) and the app's folder inside the repository (`git rev-parse --show-prefix`, "." at the top). Write the `.codesignflo/config.json` it returns and commit it.
4. Call `status` to check the connection.

Requirements on the user's side: Node.js 22 or newer (the `sync` tool returns an `npx` command that renders Storybook locally), a React app with Storybook, and a designer using the Figma desktop app with the plugin from the server's Set up page.
