import { readFile } from "node:fs/promises";
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  CreateTaskInputSchema,
  TaskSchema,
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "./task-store.js";

const resourceUri = "ui://tasks/mcp-app.html";

const TaskListSchema = z.object({
  tasks: z.array(TaskSchema),
});

export function createServer(): McpServer {
  const server = new McpServer({
    name: "My Tasks manager",
    version: "1.0.0",
  });

  registerAppTool(
    server,
    "list-tasks",
    {
      description: "List tasks and their status",
      inputSchema: z.object({}),
      outputSchema: TaskListSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: { ui: { resourceUri } },
    },
    async () => {
      const tasks = await listTasks();
      const tasksCount = tasks.length;
      return {
        structuredContent: { tasks },
        content: [{ type: "text", text: `You have ${tasksCount} tasks.` }],
      };
    },
  );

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

  server.registerTool(
    "delete-task",
    {
      description: "Delete a task",
      inputSchema: z.object({ id: z.string() }),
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

  registerAppResource(
    server,
    "task-ui",
    resourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [
        {
          uri: resourceUri,
          mimeType: RESOURCE_MIME_TYPE,
          text: await readFile(
            new URL("./dist/mcp-app.html", import.meta.url),
            "utf8",
          ),
        },
      ],
    }),
  );

  return server;
}
