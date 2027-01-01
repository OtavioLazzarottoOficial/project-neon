import { type RequestHandler, Router } from "express";
import { container } from "@/infra/container";
import { CreateTaskController } from "@/modules/tasks/infra/http/controllers/create-task.controller";
import { DeleteTaskController } from "@/modules/tasks/infra/http/controllers/delete-task.controller";
import { EditTaskController } from "@/modules/tasks/infra/http/controllers/edit-task.controller";
import { FetchDayTasksController } from "@/modules/tasks/infra/http/controllers/fetch-day-tasks.controller";
import { SetTaskDoneController } from "@/modules/tasks/infra/http/controllers/set-task-done.controller";

interface TasksRoutesDeps {
  /** Middleware que exige o access token (vem do módulo identity, montado em infra/http/routes). */
  auth: RequestHandler;
}

/** Tarefas: qualquer usuário logado, sempre com as próprias (o dono vem do token). */
export function createTasksRoutes({ auth }: TasksRoutesDeps): Router {
  const router = Router();

  const fetchDayTasksController = container.resolve(FetchDayTasksController);
  const createTaskController = container.resolve(CreateTaskController);
  const editTaskController = container.resolve(EditTaskController);
  const deleteTaskController = container.resolve(DeleteTaskController);
  const setTaskDoneController = container.resolve(SetTaskDoneController);

  router.get("/tasks", auth, (req, res) => fetchDayTasksController.handle(req, res));
  router.post("/tasks", auth, (req, res) => createTaskController.handle(req, res));
  router.put("/tasks/:id", auth, (req, res) => editTaskController.handle(req, res));
  router.delete("/tasks/:id", auth, (req, res) => deleteTaskController.handle(req, res));
  router.patch("/tasks/:id/done", auth, (req, res) => setTaskDoneController.handle(req, res));

  return router;
}
