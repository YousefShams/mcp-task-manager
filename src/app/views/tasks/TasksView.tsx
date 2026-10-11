import { useTasks } from "../../hooks/useTasks.js";
import { TaskList } from "./components/TaskList.js";
import { TasksHeader } from "./components/TasksHeader.js";

export function TasksView() {
  const { connected, tasks, busy, error, refresh } = useTasks();

  return (
    <main className="panel">
      <TasksHeader
        error={error}
        connected={connected}
        busy={busy}
        taskCount={tasks.length}
        onRefresh={refresh}
      />
      <TaskList tasks={tasks} />
    </main>
  );
}
