import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Task } from "../../shared/schemas/task.js";
import {
  connectMcpHost,
  isPreview,
  loadPreviewTasks,
  loadTasksFromServer,
} from "../core/mcpHost.js";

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
  const loadedRef = useRef(false);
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

    connectMcpHost({
      onTasksFromTool: (nextTasks) => {
        loadedRef.current = true;
        setTasks(nextTasks);
        setError(null);
      },
      onTasksFromToolError: () => {
        setError("displayTaskData");
      },
      onConnected: () => {
        setConnected(true);
      },
      onConnectFailed: () => {
        setError("connectHost");
      },
    });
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
