import type { Task } from "../schemas/task.js";

export const appStrings = {
  documentTitle: "Tasks",
  heading: "Tasks",
  refresh: "Refresh",
  empty: "No tasks yet.",
  connecting: "Connecting…",
  loading: "Loading…",
  refreshing: "Refreshing…",
  taskStatus: {
    pending: "Pending",
    in_progress: "In progress",
    completed: "Completed",
  } satisfies Record<Task["status"], string>,
  errors: {
    loadTasks: "Could not load tasks.",
    refreshTasks: "Could not refresh tasks.",
    displayTaskData: "Could not display task data.",
    connectHost: "Could not connect to the host.",
  },
} as const;
