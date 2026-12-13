# MCP Task Manager

An MCP server with an interactive MCP App UI, exposing a simple task manager that an AI host can read and modify.

## Overview

This project is a small, working example of a Model Context Protocol (MCP) server that ships its own UI. The server exposes tools to list, create, update and delete tasks, stored in a local JSON file. The `list-tasks` tool is linked to a React app that a compatible MCP host renders inline, so the task list shows up as a panel in the conversation. It started from the official MCP Apps quickstart and was reworked into a structured TypeScript project.

## Features

- Four MCP tools: `list-tasks`, `create-task`, `update-task`, `delete-task`
- Tasks have a title, description and status (`pending`, `in_progress`, `completed`)
- Task data persisted to `data/tasks.json` (created automatically on first use)
- An MCP App UI (React) served as a `ui://tasks/mcp-app.html` resource, bundled into a single HTML file with Vite
- The UI follows the host's theme, style variables and fonts, and has a Refresh button
- Two transports: Streamable HTTP (stateless, at `/mcp`) and stdio (`--stdio` flag)
- Input and output schemas shared between server and UI with Zod

## Tech stack

| Area | Technology |
| --- | --- |
| Language | TypeScript |
| MCP server | `@modelcontextprotocol/server`, `@modelcontextprotocol/express`, `@modelcontextprotocol/node` |
| MCP Apps | `@modelcontextprotocol/ext-apps` |
| UI | React 19, Vite 6, `vite-plugin-singlefile` |
| Validation | Zod |
| HTTP | Express 5, CORS |
| Dev tooling | `tsx`, `concurrently`, `cross-env` |

## Tools

| Tool | Input | Description |
| --- | --- | --- |
| `list-tasks` | none | Returns all tasks; read-only. Linked to the task UI resource |
| `create-task` | `title`, `description`, `status` | Creates a task; the id is assigned automatically (UUID) |
| `update-task` | `id`, `title`, `description`, `status` | Replaces the task with the given id |
| `delete-task` | `id` | Deletes the task and returns it |

Each tool returns structured content plus a short text summary.

## Project structure

```text
.
├── data/                       # tasks.json lives here (git-ignored)
├── docs/                       # Guide to building MCP servers and apps
└── src/
    ├── server/
    │   ├── main.ts             # HTTP and stdio transports
    │   ├── server.ts           # Creates the McpServer and registers everything
    │   ├── tools/              # One file per tool
    │   ├── resources/          # task-ui.ts serves the bundled app HTML
    │   └── stores/             # JSON-file task store
    ├── app/                    # React UI
    │   ├── core/               # mcp-app.html, styles, host bridge (mcpHost.ts)
    │   ├── hooks/              # useTasks context and data loading
    │   └── views/tasks/        # Task list view and components
    └── shared/                 # Zod schemas and UI strings used by both sides
```

## Getting started

### Prerequisites

- Node.js 20+ and npm (per the guide in `docs/`)

### Install

```bash
npm install
```

### Build

Type-checks the project and bundles the UI into `dist/`. The server reads the bundled HTML from `dist/core/mcp-app.html`, so run this at least once.

```bash
npm run build
```

### Run in development

Rebuilds the UI on change and restarts the server on change:

```bash
npm start
```

The server listens on `http://localhost:3001/mcp` (set `PORT` to change it).

To use stdio instead of HTTP:

```bash
npx tsx src/server/main.ts --stdio
```

### Try it with a host

Point an MCP host that supports MCP Apps at `http://localhost:3001/mcp`. The guide in `docs/` walks through testing with the official test host, Claude Code and ChatGPT (via a tunnel).

## Documentation

[`docs/MCP Servers and Apps Essential Guide.md`](docs/MCP%20Servers%20and%20Apps%20Essential%20Guide.md) covers core MCP concepts, creating a server, adding an App UI, testing with a host, production checks and troubleshooting.

## Notes

- The UI is a read-only task list with a Refresh button; creating, updating and deleting tasks is done through the tools.
- Storage is a single local JSON file, so this is a demo and not meant for concurrent or multi-user use.
- `package.json` still carries the name and repository metadata of the upstream quickstart template.
