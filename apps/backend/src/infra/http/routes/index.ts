import { Router } from "express";
import { HealthController } from "@/infra/http/controllers/health.controller";
import { createFinanceRoutes } from "@/modules/finance";
import { createFitnessRoutes } from "@/modules/fitness";
import { createAuthMiddleware, createIdentityRoutes } from "@/modules/identity";
import { createNutritionRoutes } from "@/modules/nutrition";
import { createTasksRoutes } from "@/modules/tasks";

/**
 * Junta as rotas de cada módulo. Um módulo novo entra aqui com o próprio createXRoutes;
 * o middleware de autenticação vem do identity e é passado para quem precisa.
 */
export function createRoutes(): Router {
  const router = Router();
  const healthController = new HealthController();
  const auth = createAuthMiddleware();

  router.get("/", (req, res) => healthController.handle(req, res));
  router.use(createIdentityRoutes());
  router.use(createFinanceRoutes({ auth }));
  router.use(createTasksRoutes({ auth }));
  router.use(createFitnessRoutes({ auth }));
  router.use(createNutritionRoutes({ auth }));

  return router;
}
