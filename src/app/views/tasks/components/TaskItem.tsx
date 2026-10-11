import type { Task } from "../../../../shared/schemas/task.js";
import { appStrings } from "../../../../shared/strings/app.js";

type TaskItemProps = {
  task: Task;
};

export function TaskItem({ task }: TaskItemProps) {
  const description = task.description.trim();

  return (
    <li className="task" data-status={task.status}>
      <div className="task-top">
        <h2 className="task-title">{task.title}</h2>
        <span className={`badge badge-${task.status}`}>
          {appStrings.taskStatus[task.status]}
        </span>
      </div>
      {description ? <p className="task-description">{description}</p> : null}
    </li>
  );
}
