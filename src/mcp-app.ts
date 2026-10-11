import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { z } from "zod";

const TaskList = z.object({
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      status: z.enum(["pending", "in_progress", "completed"]),
    }),
  ),
});

type Task = z.infer<typeof TaskList>["tasks"][number];

const STATUS_LABEL = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
} as const;

const listEl = document.querySelector<HTMLUListElement>("#tasks")!;
const emptyEl = document.querySelector<HTMLElement>("#empty")!;
const refreshButton = document.querySelector<HTMLButtonElement>("#refresh")!;
const statusEl = document.querySelector<HTMLElement>("#status")!;

const app = new App({ name: "Task UI", version: "1.0.0" });
const isPreview = new URLSearchParams(location.search).has("preview");

let connected = false;
let loaded = false;
let refreshCount = 0;

function setStatus(text: string, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("is-error", isError);
}

function setBusy(busy: boolean) {
  refreshButton.disabled = busy || !connected;
  refreshButton.classList.toggle("is-busy", busy);
  refreshButton.setAttribute("aria-busy", String(busy));
}

function summary(tasks: Task[]): string {
  if (tasks.length === 0) return "No tasks";
  const counts = { pending: 0, in_progress: 0, completed: 0 };
  for (const task of tasks) counts[task.status] += 1;
  const parts: string[] = [];
  if (counts.in_progress > 0) parts.push(`${counts.in_progress} in progress`);
  if (counts.pending > 0) parts.push(`${counts.pending} pending`);
  if (counts.completed > 0) parts.push(`${counts.completed} completed`);
  return parts.join(" · ");
}

function renderTasks(tasks: Task[]) {
  loaded = true;
  emptyEl.hidden = tasks.length > 0;
  listEl.replaceChildren(
    ...tasks.map((task) => {
      const item = document.createElement("li");
      item.className = "task";
      item.dataset.status = task.status;

      const top = document.createElement("div");
      top.className = "task-top";

      const title = document.createElement("h2");
      title.className = "task-title";
      title.textContent = task.title;

      const badge = document.createElement("span");
      badge.className = `badge badge-${task.status}`;
      badge.textContent = STATUS_LABEL[task.status];

      top.append(title, badge);
      item.append(top);

      const description = task.description.trim();
      if (description) {
        const descriptionEl = document.createElement("p");
        descriptionEl.className = "task-description";
        descriptionEl.textContent = description;
        item.append(descriptionEl);
      }

      return item;
    }),
  );
  setStatus(summary(tasks));
}

function readTasks(result: { isError?: boolean; structuredContent?: unknown }) {
  if (result.isError) throw new Error("Could not load tasks.");
  return TaskList.parse(result.structuredContent).tasks;
}

function applyHostAppearance(ctx: McpUiHostContext | undefined) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}

async function refresh(load: () => Promise<Task[]>, failureMessage: string) {
  const request = ++refreshCount;
  setBusy(true);
  setStatus(loaded ? "Refreshing…" : "Loading…");
  try {
    const tasks = await load();
    if (request !== refreshCount) return;
    renderTasks(tasks);
  } catch {
    if (request !== refreshCount) return;
    setStatus(failureMessage, true);
  } finally {
    if (request === refreshCount) setBusy(false);
  }
}

async function loadPreviewTasks(): Promise<Task[]> {
  const response = await fetch("/tasks.json");
  if (!response.ok) throw new Error("Could not load tasks.");
  return TaskList.parse(await response.json()).tasks;
}

refreshButton.addEventListener("click", () => {
  if (isPreview) {
    void refresh(loadPreviewTasks, "Could not refresh tasks.");
    return;
  }
  void refresh(
    async () =>
      readTasks(
        await app.callServerTool({ name: "list-tasks", arguments: {} }),
      ),
    "Could not refresh tasks.",
  );
});

if (isPreview) {
  connected = true;
  void refresh(loadPreviewTasks, "Could not load tasks.");
} else {
  app.ontoolresult = (result) => {
    try {
      renderTasks(readTasks(result));
    } catch {
      setStatus("Could not display task data.", true);
    }
  };

  app.onhostcontextchanged = (ctx) => {
    applyHostAppearance(ctx);
  };

  void app.connect().then(
    () => {
      connected = true;
      setBusy(false);
      applyHostAppearance(app.getHostContext());
      if (!loaded) setStatus("Loading…");
    },
    () => {
      setStatus("Could not connect to the host.", true);
    },
  );
}
