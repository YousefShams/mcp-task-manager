import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { TaskListSchema } from "../../shared/schemas/task.js";
import type { Task } from "../../shared/schemas/task.js";

export const isPreview = new URLSearchParams(location.search).has("preview");

const mcpApp = new App({ name: "Task UI", version: "1.0.0" });

export type McpHostHandlers = {
  onTasksFromTool: (tasks: Task[]) => void;
  onTasksFromToolError: () => void;
  onConnected: () => void;
  onConnectFailed: () => void;
};

export function connectMcpHost(handlers: McpHostHandlers): void {
  mcpApp.ontoolresult = (result) => {
    try {
      handlers.onTasksFromTool(parseTasksFromToolResult(result));
    } catch {
      handlers.onTasksFromToolError();
    }
  };

  mcpApp.onhostcontextchanged = (ctx) => {
    applyHostAppearance(ctx);
  };

  void mcpApp.connect().then(
    () => {
      applyHostAppearance(mcpApp.getHostContext());
      handlers.onConnected();
    },
    () => {
      handlers.onConnectFailed();
    },
  );
}


// Helper functions
function applyHostAppearance(ctx: McpUiHostContext | undefined) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}

function parseTasksFromToolResult(result: {
  isError?: boolean;
  structuredContent?: unknown;
}): Task[] {
  if (result.isError) {
    throw new Error("tool_error");
  }
  return TaskListSchema.parse(result.structuredContent).tasks;
}

export async function loadPreviewTasks(): Promise<Task[]> {
  const response = await fetch("/tasks.json");
  if (!response.ok) {
    throw new Error("fetch_failed");
  }
  return TaskListSchema.parse(await response.json()).tasks;
}

export async function loadTasksFromServer(): Promise<Task[]> {
  return parseTasksFromToolResult(
    await mcpApp.callServerTool({ name: "list-tasks", arguments: {} }),
  );
}
