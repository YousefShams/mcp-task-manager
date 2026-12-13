import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { TaskListSchema } from "../../shared/schemas/task.js";
import type { Task } from "../../shared/schemas/task.js";
import {
  callServerTool,
  configure,
  connect,
  type McpToolResult,
} from "../core/mcpHost.js";

export const isPreview = new URLSearchParams(location.search).has("preview");

function parseTasksFromToolResult(result: McpToolResult): Task[] {
  if (result.isError) {
    throw new Error("tool_error");
  }
  return TaskListSchema.parse(result.structuredContent).tasks;
}

function tasksFromToolResult(result: McpToolResult): Task[] | null {
  if (result.isError) return null;
  const list = TaskListSchema.safeParse(result.structuredContent);
  if (list.success) return list.data.tasks;
  return null;
}

async function loadPreviewTasks(): Promise<Task[]> {
  const response = await fetch("/tasks.json");
  if (!response.ok) {
    throw new Error("fetch_failed");
  }
  return TaskListSchema.parse(await response.json()).tasks;
}

async function loadTasksFromServer(): Promise<Task[]> {
  return parseTasksFromToolResult(
    await callServerTool({ name: "list-tasks", arguments: {} }),
  );
}

export type TaskLoadError =
  | "loadTasks"
  | "refreshTasks"
  | "displayTaskData"
  | "connectHost";

export type TasksContextValue = {
  connected: boolean;
  tasks: Task[];
  busy: boolean;
  error: TaskLoadError | null;
  refresh: () => void;
};

const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(isPreview);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TaskLoadError | null>(null);
  // Tracks whether tasks have been loaded at least once to prevent redundant loading or rendering logic
  const loadedRef = useRef(false);
  // Tracks the number of refresh requests to detect concurrent requests and prevent state updates from stale data
  const refreshCountRef = useRef(0);

  const runLoad = useCallback(
    async (load: () => Promise<Task[]>, failure: TaskLoadError) => {
      const request = ++refreshCountRef.current;
      setBusy(true);
      setError(null);
      try {
        const nextTasks = await load();
        if (request !== refreshCountRef.current) return;
        loadedRef.current = true;
        setTasks(nextTasks);
      } catch {
        if (request !== refreshCountRef.current) return;
        setError(failure);
      } finally {
        if (request === refreshCountRef.current) setBusy(false);
      }
    },
    [],
  );

  const refresh = useCallback(() => {
    const load = isPreview ? loadPreviewTasks : loadTasksFromServer;
    void runLoad(load, "refreshTasks");
  }, [runLoad]);

  useEffect(() => {
    if (isPreview) {
      void runLoad(loadPreviewTasks, "loadTasks");
      return;
    }

    configure({
      onToolResult: (result) => {
        const nextTasks = tasksFromToolResult(result);
        if (nextTasks) {
          loadedRef.current = true;
          setTasks(nextTasks);
          setError(null);
          return;
        }
        if (result.isError) {
          setError("displayTaskData");
          return;
        }
        // create-task / delete-task / etc. — reload the list
        void runLoad(loadTasksFromServer, "refreshTasks");
      },
      onConnected: () => {
        setConnected(true);
      },
      onConnectFailed: () => {
        setError("connectHost");
      },
    });
    connect();
  }, [runLoad]);

  const value: TasksContextValue = {
    connected,
    tasks,
    busy,
    error,
    refresh,
  };

  return (
    <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
  );
}

export function useTasks(): TasksContextValue {
  const ctx = useContext(TasksContext);
  if (!ctx) {
    throw new Error("useTasks must be used within TasksProvider");
  }
  return ctx;
}
