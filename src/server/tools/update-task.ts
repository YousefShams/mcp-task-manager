import type { McpServer } from "@modelcontextprotocol/server";
import { TaskSchema } from "../../shared/schemas/task.js";
import { updateTask } from "../stores/task-store.js";

export function registerUpdateTaskTool(server: McpServer): void {
  server.registerTool(
    "update-task",
    {
      description: "Update a task",
      inputSchema: TaskSchema,
      outputSchema: TaskSchema,
    },
    async (input) => {
      const task = await updateTask(input);
      return {
        structuredContent: task,
        content: [
          {
            type: "text",
            text: `Updated task "${task.title}" (${task.id}).`,
          },
        ],
      };
    },
  );
}
