import { type RequestHandler, Router } from "express";
import { container } from "@/infra/container";
import {
  CreateExerciseController,
  DeleteExerciseController,
  EditExerciseController,
  FetchExercisesController,
} from "@/modules/fitness/infra/http/controllers/exercises.controllers";
import {
  CreateWorkoutPlanController,
  DeleteWorkoutPlanController,
  EditWorkoutPlanController,
  FetchWorkoutPlansController,
} from "@/modules/fitness/infra/http/controllers/workout-plans.controllers";
import {
  AddWorkoutSetController,
  DeleteWorkoutController,
  FetchWorkoutsController,
  FinishWorkoutController,
  GetWorkoutController,
  GetWorkoutInProgressController,
  GetWorkoutProgressController,
  RemoveWorkoutSetController,
  StartWorkoutController,
  UpdateWorkoutSetController,
} from "@/modules/fitness/infra/http/controllers/workouts.controllers";

interface FitnessRoutesDeps {
  /** Middleware que exige o access token (vem do módulo identity, montado em infra/http/routes). */
  auth: RequestHandler;
}

type Controller = { handle: RequestHandler };

/** Academia: qualquer usuário logado, sempre com os próprios dados (o dono vem do token). */
export function createFitnessRoutes({ auth }: FitnessRoutesDeps): Router {
  const router = Router();
  const handle = (controller: Controller): RequestHandler => (req, res, next) => controller.handle(req, res, next);

  // Lista de exercícios (catálogo do usuário)
  router.get("/exercises", auth, handle(container.resolve(FetchExercisesController)));
  router.post("/exercises", auth, handle(container.resolve(CreateExerciseController)));
  router.put("/exercises/:id", auth, handle(container.resolve(EditExerciseController)));
  router.delete("/exercises/:id", auth, handle(container.resolve(DeleteExerciseController)));

  // Fichas
  router.get("/workout-plans", auth, handle(container.resolve(FetchWorkoutPlansController)));
  router.post("/workout-plans", auth, handle(container.resolve(CreateWorkoutPlanController)));
  router.put("/workout-plans/:id", auth, handle(container.resolve(EditWorkoutPlanController)));
  router.delete("/workout-plans/:id", auth, handle(container.resolve(DeleteWorkoutPlanController)));

  // Treinos feitos ("current" antes de ":id")
  router.get("/workouts", auth, handle(container.resolve(FetchWorkoutsController)));
  router.post("/workouts", auth, handle(container.resolve(StartWorkoutController)));
  router.get("/workouts/current", auth, handle(container.resolve(GetWorkoutInProgressController)));
  router.get("/workouts/:id", auth, handle(container.resolve(GetWorkoutController)));
  router.delete("/workouts/:id", auth, handle(container.resolve(DeleteWorkoutController)));
  router.patch("/workouts/:id/finish", auth, handle(container.resolve(FinishWorkoutController)));
  router.post("/workouts/:id/exercises/:exerciseId/sets", auth, handle(container.resolve(AddWorkoutSetController)));
  router.patch("/workouts/:id/sets/:setId", auth, handle(container.resolve(UpdateWorkoutSetController)));
  router.delete("/workouts/:id/sets/:setId", auth, handle(container.resolve(RemoveWorkoutSetController)));

  // Evolução da carga
  router.get("/workout-progress", auth, handle(container.resolve(GetWorkoutProgressController)));

  return router;
}
