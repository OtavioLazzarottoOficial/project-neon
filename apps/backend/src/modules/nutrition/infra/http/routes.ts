import { type RequestHandler, Router } from "express";
import { container } from "@/infra/container";
import {
  CreateFoodController,
  DeleteFoodController,
  EditFoodController,
  FetchFoodsController,
} from "@/modules/nutrition/infra/http/controllers/foods.controllers";
import {
  AddMealEntryController,
  AddWaterIntakeController,
  DeleteMealEntryController,
  DeleteWaterIntakeController,
  EditMealEntryController,
  GetNutritionDayController,
  GetNutritionHistoryController,
  SetNutritionGoalsController,
} from "@/modules/nutrition/infra/http/controllers/nutrition-day.controllers";

interface NutritionRoutesDeps {
  /** Middleware que exige o access token (vem do módulo identity, montado em infra/http/routes). */
  auth: RequestHandler;
}

type Controller = { handle: RequestHandler };

/** Alimentação: qualquer usuário logado, sempre com os próprios dados (o dono vem do token). */
export function createNutritionRoutes({ auth }: NutritionRoutesDeps): Router {
  const router = Router();
  const handle = (controller: Controller): RequestHandler => (req, res, next) => controller.handle(req, res, next);

  // Lista de alimentos
  router.get("/foods", auth, handle(container.resolve(FetchFoodsController)));
  router.post("/foods", auth, handle(container.resolve(CreateFoodController)));
  router.put("/foods/:id", auth, handle(container.resolve(EditFoodController)));
  router.delete("/foods/:id", auth, handle(container.resolve(DeleteFoodController)));

  // O dia: refeições, totais, água e metas
  router.get("/nutrition", auth, handle(container.resolve(GetNutritionDayController)));
  router.get("/nutrition/history", auth, handle(container.resolve(GetNutritionHistoryController)));
  router.post("/meal-entries", auth, handle(container.resolve(AddMealEntryController)));
  router.patch("/meal-entries/:id", auth, handle(container.resolve(EditMealEntryController)));
  router.delete("/meal-entries/:id", auth, handle(container.resolve(DeleteMealEntryController)));
  router.put("/nutrition-goals", auth, handle(container.resolve(SetNutritionGoalsController)));
  router.post("/water-intakes", auth, handle(container.resolve(AddWaterIntakeController)));
  router.delete("/water-intakes/:id", auth, handle(container.resolve(DeleteWaterIntakeController)));

  return router;
}
