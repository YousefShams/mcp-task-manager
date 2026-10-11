import type { Task } from "../../../../shared/schemas/task.js";
import { appStrings } from "../../../../shared/strings/app.js";
import { TaskItem } from "./TaskItem.js";

type TaskListProps = {
  tasks: Task[];
};

export function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return <p className="empty">{appStrings.empty}</p>;
  }

  return (
    <ul id="tasks" className="tasks">
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}
    </ul>
  );
}
