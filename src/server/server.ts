import { McpServer } from "@modelcontextprotocol/server";
import { registerTaskUiResource } from "./resources/task-ui.js";
import { registerCreateTaskTool } from "./tools/create-task.js";
import { registerDeleteTaskTool } from "./tools/delete-task.js";
import { registerListTasksTool } from "./tools/list-tasks.js";
import { registerUpdateTaskTool } from "./tools/update-task.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "My Tasks manager",
    version: "1.0.0",
  });

  registerListTasksTool(server);
  registerCreateTaskTool(server);
  registerUpdateTaskTool(server);
  registerDeleteTaskTool(server);
  registerTaskUiResource(server);

  return server;
}
