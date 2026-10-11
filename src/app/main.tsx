import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { appStrings } from "../shared/strings/app.js";
import { TasksProvider } from "./hooks/useTasks.js";
import { TasksView } from "./views/tasks/TasksView.js";
import "./core/mcp-app.css";

type AppView = "tasks";

function App() {
  const [view] = useState<AppView>("tasks");

  useEffect(() => {
    document.title = appStrings.documentTitle;
  }, []);

  return (
    <TasksProvider>
      {view === "tasks" && <TasksView />}
    </TasksProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
