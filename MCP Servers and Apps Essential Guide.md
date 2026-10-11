# MCP Servers and Apps — Essential Guide

## 1. Core concepts

**Model Context Protocol (MCP)** lets AI applications discover and call your tools through a standard interface.

- **Host:** ChatGPT, Claude, or another AI application.
- **Client:** the host's connection to your server.
- **Server:** your program exposing tools, resources, and prompts.
- **MCP App:** an MCP server with an interactive UI rendered by a compatible host.

```text
AI host → MCP server → backend or database
App UI ↔ host bridge ↔ MCP server
```

The model selects a tool and supplies arguments. Your server validates, authorizes, executes, and returns the result.


| Capability | Purpose                                                   |
| ---------- | --------------------------------------------------------- |
| Tool       | Callable operation, such as `list_tasks` or `create_task` |
| Resource   | Content read by URI, including an App's HTML              |
| Prompt     | Reusable instruction template                             |


**REST and MCP work together:** a mobile/web app can call `GET /api/tasks`; an MCP tool can call that same backend. Keep existing business logic in the backend.

Use MCP for reusable AI access to tools and data. Add an App when forms, charts, or direct interaction help. Ordinary app networking does not need MCP.

## 2. Start a project

Requires Node.js 20+, npm, and Git. This pinned official starter supplies HTTP transport and UI bundling.

```bash
git clone --depth 1 --branch v2.0.3 \
  https://github.com/modelcontextprotocol/ext-apps.git
cp -R ext-apps/examples/quickstart my-mcp-app
cd my-mcp-app
npm install
```

Keep `main.ts`, Vite configuration, and TypeScript configuration. Edit:

- `server.ts`: tools and UI resource.
- `mcp-app.html`: interface markup.
- `src/mcp-app.ts`: UI logic and host bridge.

Use compatible SDK versions. This starter uses v2 `@modelcontextprotocol/server`; older examples use v1 `@modelcontextprotocol/sdk`.

## 3. Create an MCP server

Replace `server.ts` with:

```ts
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const TaskList = z.object({ tasks: z.array(z.object({
  id: z.string(), title: z.string(), done: z.boolean(),
})) });

// Demo data: replace with your repository or backend call.
const tasks = [{ id: "1", title: "Learn MCP", done: false }];

export function createServer() {
  const server = new McpServer({ name: "tasks", version: "1.0.0" });

  server.registerTool("list_tasks", {
    description: "List tasks and their completion status.",
    inputSchema: z.object({}),
    outputSchema: TaskList,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async () => ({
    structuredContent: { tasks },
    content: [{ type: "text", text: JSON.stringify({ tasks }) }],
  }));

  return server;
}
```

Every tool needs a clear **name**, **description**, **input schema**, and **handler**. For arguments, use schemas such as `z.object({ title: z.string().trim().min(1) })`.

Result fields:

- `structuredContent`: validated data for the UI and client.
- `content`: model-readable text or other supported content blocks.
- `isError: true`: expected operation failure, such as a missing task. Return useful error text instead of an empty success result.



### Run and test

```bash
npx tsx main.ts
# Streamable HTTP endpoint: http://localhost:3001/mcp
```

```bash
npx @modelcontextprotocol/inspector@latest
```

In Inspector, select **Streamable HTTP**, connect to the endpoint, and call `list_tasks` with `{}`.

**stdio** is for a host launching a local process. Create `local.ts`:

```ts
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";
await serveStdio(createServer);
```

```bash
npx @modelcontextprotocol/inspector npx tsx local.ts
```

For stdio, reserve stdout for MCP messages. Use `console.error()` for logs.

## 4. Add an MCP App

An App needs **tool metadata + a UI resource + a host bridge**.

### Link the tool to its UI

Add these imports and constant to `server.ts`:

```ts
import { readFile } from "node:fs/promises";
import {
  registerAppTool, registerAppResource, RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";

const resourceUri = "ui://tasks/mcp-app.html";
```

Replace `server.registerTool("list_tasks", ...` with `registerAppTool(server, "list_tasks", ...`. Add this field to its configuration:

```ts
_meta: { ui: { resourceUri } },
```

Inside `createServer()`, before `return server`, register the matching resource:

```ts
registerAppResource(server, "task-ui", resourceUri,
  { mimeType: RESOURCE_MIME_TYPE }, async () => ({
    contents: [{
      uri: resourceUri,
      mimeType: RESOURCE_MIME_TYPE,
      text: await readFile(
        new URL("./dist/mcp-app.html", import.meta.url), "utf8"),
    }],
  }));
```

`ui://` identifies an MCP resource; it is not a website URL.

**Naming:** The part after `ui://` is an arbitrary id (for example `ui://tasks/list`). It does **not** have to match your HTML entry file (`mcp-app.html`) or the built output path. What must match is the **same string** on the tool (`_meta.ui.resourceUri`) and on the resource (`registerAppResource` and each `contents[].uri`). Your server handler chooses which file to read—for this starter, Vite writes `dist/mcp-app.html` because `INPUT=mcp-app.html` in the build script, independent of the `ui://` label.

### Create the interface

Replace `mcp-app.html` with:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tasks</title>
</head>
<body>
  <ul id="tasks"></ul>
  <button id="refresh" disabled>Refresh</button>
  <p id="status" role="status">Connecting...</p>
  <script type="module" src="/src/mcp-app.ts"></script>
</body>
</html>
```

Replace `src/mcp-app.ts` with:

```ts
import { App } from "@modelcontextprotocol/ext-apps";
import { z } from "zod";

const TaskList = z.object({ tasks: z.array(z.object({
  id: z.string(), title: z.string(), done: z.boolean(),
})) });
const app = new App({ name: "Task UI", version: "1.0.0" });
const list = document.querySelector<HTMLUListElement>("#tasks")!;
const button = document.querySelector<HTMLButtonElement>("#refresh")!;
const status = document.querySelector<HTMLElement>("#status")!;

function receive(result: { isError?: boolean; structuredContent?: unknown }) {
  if (result.isError) throw new Error("Could not load tasks.");
  const data = TaskList.parse(result.structuredContent);
  list.replaceChildren(...data.tasks.map(task => {
    const row = document.createElement("li");
    row.textContent = `${task.done ? "Done" : "Pending"}: ${task.title}`;
    return row;
  }));
  status.textContent = `${data.tasks.length} tasks`;
}

// Register before connecting to receive the initial tool result.
app.ontoolresult = result => {
  try { receive(result); }
  catch { status.textContent = "Could not display task data."; }
};

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Loading...";
  try {
    receive(await app.callServerTool({ name: "list_tasks", arguments: {} }));
  } catch { status.textContent = "Could not refresh tasks."; }
  finally { button.disabled = false; }
});

void app.connect().then(
  () => { button.disabled = false; },
  () => { status.textContent = "Could not connect to the host."; },
);
```

**Bridge methods:** `ontoolresult` receives host-delivered results; `callServerTool()` invokes an allowed server tool through the host; `connect()` initializes the bridge. Keep backend credentials out of the UI.

```bash
npm run build
npm start
```

Vite bundles the UI into `dist/mcp-app.html`. React and other web frameworks can use the same bridge. Use portable MCP Apps APIs first; host-specific extensions are optional.

## 5. Test the UI and connect a host

Inspector tests tools. Use the official test host to verify UI rendering, result delivery, and buttons. In another terminal:

```bash
cd /absolute/path/ext-apps
npm install
cd examples/basic-host
SERVERS='["http://localhost:3001/mcp"]' npm start
```

Open `http://localhost:8080`, select your server, and call `list_tasks`.

**Claude Code**:

```bash
claude mcp add --transport stdio tasks \
  -- npx tsx /absolute/path/my-mcp-app/local.ts
claude mcp list
```

### ChatGPT from your laptop (Secure MCP Tunnel)

ChatGPT cannot open `http://localhost:3001/mcp` on your machine. A **Secure MCP Tunnel** is the bridge:

```text
ChatGPT  →  OpenAI tunnel  →  tunnel-client (your Mac)  →  localhost:3001/mcp
```

`tunnel-client` calls OpenAI **outbound**. Your MCP server never needs a public URL. While you use ChatGPT, keep both of these running:

1. The MCP server (`npm start`)
2. `tunnel-client run`

Official guide: [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

#### What to collect first

| You need | Where to get it |
|---|---|
| Tunnel ID (`tunnel_…`) | [Platform → Tunnels](https://platform.openai.com/settings/organization/tunnels). Create a tunnel, copy the ID, and link it to the ChatGPT workspace you will use. |
| Runtime API key (`sk-…`) | [Platform → API keys](https://platform.openai.com/settings/organization/api-keys). This is **not** on the tunnel page. Create a **Restricted** key with **Tunnels Read** and **Tunnels Use**. |
| Local MCP URL | `http://localhost:3001/mcp` after `npm start` |

Your Platform role needs **Tunnels Use**. Creating or editing a tunnel also needs **Tunnels Manage**.

#### Do this once

**1. Install `tunnel-client`**

Download it from the [tunnels page](https://platform.openai.com/settings/organization/tunnels) or [GitHub releases](https://github.com/openai/tunnel-client/releases/latest). On Apple Silicon, use `tunnel-client-v*-darwin-arm64.zip`. Put the `tunnel-client` binary on your `PATH` (for example `~/.local/bin`).

**2. Save a profile**

Start the MCP server first, then:

```bash
export CONTROL_PLANE_API_KEY="sk-..."

tunnel-client init \
  --sample sample_mcp_remote_no_auth \
  --profile local-http \
  --tunnel-id tunnel_0123456789abcdef0123456789abcdef \
  --mcp-server-url http://localhost:3001/mcp
```

That writes `~/.config/tunnel-client/local-http.yaml`. Use `sample_mcp_remote_no_auth` for a local HTTP server with no OAuth. Some older docs say `sample_mcp_http_local`; that name is not valid. List real samples with:

```bash
tunnel-client profiles samples list
```

Run `init` again only if the tunnel ID or MCP URL changes (`--force` replaces an existing profile).

**3. Add the plugin in ChatGPT**

With `tunnel-client run` already healthy (next section):

1. Open [ChatGPT Plugins](https://chatgpt.com/plugins).
2. **Add custom MCP server** → **Connection: Tunnel**.
3. Pick your tunnel, or paste the tunnel ID.
4. Accept the warning and **Create as a plugin**.

If the tunnel is missing, it is probably linked only to a Platform org, not to this ChatGPT workspace.

#### Do this every time you want ChatGPT to use the server

Terminal 1 — MCP server:

```bash
npm start
```

Terminal 2 — tunnel:

```bash
export CONTROL_PLANE_API_KEY="sk-..."
tunnel-client doctor --profile local-http --explain
tunnel-client run --profile local-http
```

Leave `run` open. `doctor` should say `RESULT ok` before you continue. Status page: [http://127.0.0.1:8080/ui](http://127.0.0.1:8080/ui).

Then in ChatGPT, type `@` and pick the plugin. Ask it to use a tool, for example list tasks. After you change tool names or schemas, refresh the plugin connection so ChatGPT picks up the new metadata.

#### Public server instead of a tunnel

A tunnel is for private testing. A plugin you publish needs a stable public **HTTPS** `/mcp` URL. See [Connect ChatGPT](https://developers.openai.com/plugins/deploy/connect-chatgpt).

UI requires an Apps-capable host. Tools can work even when the App UI does not render.

## 6. Essential production checks

- **Data:** demo data is not persistence. Use a database or existing backend, scoped to the authenticated user and tenant.
- **Permissions:** authenticate and authorize each call. Tool annotations and AI approval do not replace server checks.
- **Failures:** validate external payloads, use timeouts, and surface errors. Keep previous UI data when a refresh fails.
- **Writes:** prevent duplicate submissions and make retries safe. Re-fetch or use revisions when updates can race.
- **Security:** keep secrets server-side; use HTTPS, Host/Origin checks, restricted CORS, and required UI CSP metadata. Treat external content as untrusted.
- **Deployment:** replace development watch scripts with a production server entry point. This starter's build emits UI and TypeScript declarations, not runnable server JavaScript.
- **Verification:** test empty data, malformed input, missing records, permission failures, and both chat and UI interaction.



## 7. Troubleshooting

| Problem | Check |
|---|---|
| Tools missing | Registration, connection status, SDK versions, refreshed metadata |
| stdio fails | Wrong executable path or non-MCP logs on stdout |
| Remote connection fails | Reachable endpoint, `/mcp`, authentication, Host/Origin rules |
| Tunnel `init` rejects the sample name | `tunnel-client profiles samples list`. Local HTTP with no OAuth: `sample_mcp_remote_no_auth` |
| Tunnel `doctor` fails the API key | Restricted key on [API keys](https://platform.openai.com/settings/organization/api-keys) with Tunnels Read + Use, exported as `CONTROL_PLANE_API_KEY` |
| Tunnel missing in ChatGPT | Link the tunnel to that ChatGPT workspace, not only a Platform org. Keep `tunnel-client run` up |
| ChatGPT calls the plugin but tools fail | Both `npm start` and `tunnel-client run` must be running. Re-run `doctor --explain` |
| Tools work but UI does not | Host support, matching resource URI, MIME type, built HTML |
| UI stays loading | Bridge connection, handlers registered before `connect()`, valid output |




## References

- [MCP documentation](https://modelcontextprotocol.io/)
- [TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/)
- [Pinned Apps starter](https://github.com/modelcontextprotocol/ext-apps/tree/v2.0.3/examples/quickstart)
- [MCP Apps SDK](https://apps.extensions.modelcontextprotocol.io/)
- [ChatGPT UI integration](https://developers.openai.com/plugins/build/chatgpt-ui)
- [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)
- [tunnel-client releases](https://github.com/openai/tunnel-client/releases/latest)
- [Claude Code MCP setup](https://code.claude.com/docs/en/mcp)

Version baseline: 10 October 2026. Keep compatible dependencies together when upgrading.