import type { McpServer } from "@modelcontextprotocol/server";
import { DeleteTaskInputSchema, TaskSchema } from "../../shared/schemas/task.js";
import { deleteTask } from "../stores/task-store.js";

export function registerDeleteTaskTool(server: McpServer): void {
  server.registerTool(
    "delete-task",
    {
      description: "Delete a task",
      inputSchema: DeleteTaskInputSchema,
      outputSchema: TaskSchema,
    },
    async (input) => {
      const task = await deleteTask(input.id);
      return {
        structuredContent: task,
        content: [
          {
            type: "text",
            text: `Deleted task "${task.title}" (${task.id}).`,
          },
        ],
      };
    },
  );
}
