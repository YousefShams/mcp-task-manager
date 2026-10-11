import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(["pending", "in_progress", "completed"]),
});

export const TaskListFileSchema = z.object({
  tasks: z.array(TaskSchema),
});

export const CreateTaskInputSchema = TaskSchema.omit({ id: true });

export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskInputSchema>;

const tasksFilePath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "tasks.json",
);

async function readTaskFile(): Promise<Task[]> {
  let raw: string;
  try {
    raw = await fs.readFile(tasksFilePath, "utf8");
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as NodeJS.ErrnoException).code === "ENOENT"
    ) {
      await writeTaskFile([]);
      return [];
    }
    throw error;
  }

  const parsed = TaskListFileSchema.parse(JSON.parse(raw));
  return parsed.tasks;
}

async function writeTaskFile(tasks: Task[]): Promise<void> {
  const payload = JSON.stringify({ tasks }, null, 2) + "\n";
  await fs.writeFile(tasksFilePath, payload, "utf8");
}

export async function listTasks(): Promise<Task[]> {
  return readTaskFile();
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const task: Task = { id: randomUUID(), ...input };
  const tasks = await readTaskFile();
  tasks.push(task);
  await writeTaskFile(tasks);
  return task;
}

export async function updateTask(task: Task): Promise<Task> {
  const tasks = await readTaskFile();
  const index = tasks.findIndex((existing) => existing.id === task.id);
  if (index === -1) {
    throw new Error(`Task with id "${task.id}" not found`);
  }
  tasks[index] = task;
  await writeTaskFile(tasks);
  return task;
}

export async function deleteTask(id: string): Promise<Task> {
  const tasks = await readTaskFile();
  const index = tasks.findIndex((existing) => existing.id === id);
  if (index === -1) {
    throw new Error(`Task with id "${id}" not found`);
  }
  const [removed] = tasks.splice(index, 1);
  await writeTaskFile(tasks);
  return removed;
}
