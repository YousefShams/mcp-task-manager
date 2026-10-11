import type { McpServer } from "@modelcontextprotocol/server";
import { CreateTaskInputSchema, TaskSchema } from "../../shared/schemas/task.js";
import { createTask } from "../stores/task-store.js";

export function registerCreateTaskTool(server: McpServer): void {
  server.registerTool(
    "create-task",
    {
      description: "Create a new task (id is assigned automatically)",
      inputSchema: CreateTaskInputSchema,
      outputSchema: TaskSchema,
    },
    async (input) => {
      const task = await createTask(input);
      return {
        structuredContent: task,
        content: [
          {
            type: "text",
            text: `Created task "${task.title}" (${task.id}).`,
          },
        ],
      };
    },
  );
}
