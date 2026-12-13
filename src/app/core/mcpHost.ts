import { App, applyDocumentTheme, applyHostFonts, applyHostStyleVariables} from "@modelcontextprotocol/ext-apps";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";

const mcpApp = new App({ name: "Task UI", version: "1.0.0" });

let configuration: McpHostConfiguration | null = null;

// Configure the MCP host with the given handlers
export function configure(handlers: McpHostHandlers): void {
  configuration = { handlers };

  mcpApp.ontoolresult = (result) => {
    configuration?.handlers.onToolResult(result);
  };

  mcpApp.onhostcontextchanged = (ctx) => {
    applyHostAppearance(ctx);
  };
}


// Connect to the MCP host
export function connect(): void {
  if (!configuration) {
    throw new Error("mcpHost must be configured before connect");
  }

  void mcpApp.connect().then(
    () => {
      applyHostAppearance(mcpApp.getHostContext());
      configuration?.handlers.onConnected();
    },
    () => {
      configuration?.handlers.onConnectFailed();
    },
  );
}

export async function callServerTool(request: {
  name: string;
  arguments: Record<string, unknown>;
}): Promise<McpToolResult> {
  return mcpApp.callServerTool(request);
}

function applyHostAppearance(ctx: McpUiHostContext | undefined) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}

// Types for the MCP host
export type McpToolResult = {
  isError?: boolean;
  structuredContent?: unknown;
};

export type McpHostHandlers = {
  /** Fired for each tool-result notification from the host (any tool, any shape). */
  onToolResult: (result: McpToolResult) => void;
  onConnected: () => void;
  onConnectFailed: () => void;
};

type McpHostConfiguration = {
  handlers: McpHostHandlers;
};

