import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/server";
import { ListTasksInputSchema, TaskListSchema } from "../../shared/schemas/task.js";
import { taskUiResourceUri } from "../resources/task-ui.js";
import { listTasks } from "../stores/task-store.js";

export function registerListTasksTool(server: McpServer): void {
  registerAppTool(
    server,
    "list-tasks",
    {
      description: "List tasks and their status.",
      inputSchema: ListTasksInputSchema,
      outputSchema: TaskListSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: { ui: { resourceUri: taskUiResourceUri } },
    },
    async () => {
      const tasks = await listTasks();
      const tasksCount = tasks.length;
      return {
        structuredContent: { tasks },
        content: [
          { type: "text", text: `You have ${tasksCount} tasks.` },
        ],
      };
    },
  );
}
