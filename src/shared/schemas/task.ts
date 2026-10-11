import { z } from "zod";

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(["pending", "in_progress", "completed"]),
});

export const TaskListSchema = z.object({
  tasks: z.array(TaskSchema),
});

export const CreateTaskInputSchema = TaskSchema.omit({ id: true });

export const DeleteTaskInputSchema = z.object({
  id: z.string(),
});

export const ListTasksInputSchema = z.object({});

export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskInputSchema>;
