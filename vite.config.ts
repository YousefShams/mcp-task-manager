import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { createLogger, defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(projectRoot, "src/app");

const isDevelopment = process.env.NODE_ENV === "development";

const prefixedLogger = createLogger();
for (const level of ["info", "warn", "error"] as const) {
  const fn = prefixedLogger[level];
  prefixedLogger[level] = (msg, opts) => fn(msg.replace(/^/mg, "[vite] "), opts);
}

export default defineConfig({
  root: appRoot,
  publicDir: path.join(projectRoot, "data"),
  customLogger: prefixedLogger,
  plugins: [react(), viteSingleFile()],
  build: {
    sourcemap: isDevelopment ? "inline" : undefined,
    cssMinify: !isDevelopment,
    minify: !isDevelopment,
    outDir: path.join(projectRoot, "dist"),
    emptyOutDir: false,
    rollupOptions: {
      input: path.join(appRoot, "core/mcp-app.html"),
    },
  },
});
