import { appStrings } from "../../../../shared/strings/app.js";
import { isPreview } from "../../../core/mcpHost.js";
import type { TaskLoadError } from "../../../hooks/useTasks.js";

type TasksHeaderProps = {
  error: TaskLoadError | null;
  connected: boolean;
  busy: boolean;
  taskCount: number;
  onRefresh: () => void;
};

function statusMessage(
  error: TaskLoadError | null,
  connected: boolean,
  busy: boolean,
  taskCount: number,
): string {
  if (error) return appStrings.errors[error];
  if (!connected && !isPreview) return appStrings.connecting;
  if (busy && taskCount === 0) return appStrings.loading;
  if (busy) return appStrings.refreshing;
  return "";
}

export function TasksHeader({
  error,
  connected,
  busy,
  taskCount,
  onRefresh,
}: TasksHeaderProps) {
  const status = statusMessage(error, connected, busy, taskCount);

  return (
    <header className="header">
      <div>
        <h1>{appStrings.heading}</h1>
        <p
          id="status"
          role="status"
          className={error ? "is-error" : undefined}
        >
          {status}
        </p>
      </div>
      <button
        id="refresh"
        type="button"
        disabled={busy || !connected}
        className={busy ? "is-busy" : undefined}
        aria-busy={busy}
        onClick={onRefresh}
      >
        <span className="refresh-icon" aria-hidden="true">
          ↻
        </span>
        {appStrings.refresh}
      </button>
    </header>
  );
}
