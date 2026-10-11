import { readFile } from "node:fs/promises";
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/server";

export const taskUiResourceUri = "ui://tasks/mcp-app.html";

const bundledAppHtml = new URL(
  "../../../dist/core/mcp-app.html",
  import.meta.url,
);

export function registerTaskUiResource(server: McpServer): void {
  registerAppResource(
    server,
    "task-ui",
    taskUiResourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async () => ({
      contents: [
        {
          uri: taskUiResourceUri,
          mimeType: RESOURCE_MIME_TYPE,
          text: await readFile(bundledAppHtml, "utf8"),
        },
      ],
    }),
  );
}
