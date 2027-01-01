import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { today, toDayString } from '@/core/date/day';
import { idParamsSchema, validationError } from '@/infra/http/validation/common-schemas';
import {
  AddMealEntryUseCase,
  AddWaterIntakeUseCase,
  DeleteMealEntryUseCase,
  DeleteWaterIntakeUseCase,
  EditMealEntryUseCase,
  GetNutritionDayUseCase,
  GetNutritionHistoryUseCase,
  SetNutritionGoalsUseCase,
} from '@/modules/nutrition/domain/application/usecases/nutrition-day';
import {
  MealEntryPresenter,
  NutritionDayPresenter,
  WaterIntakePresenter,
} from '@/modules/nutrition/infra/http/presenters/nutrition-presenters';
import {
  mealEntryBodySchema,
  mealEntryPatchSchema,
  nutritionDayQuerySchema,
  nutritionGoalsBodySchema,
  nutritionHistoryQuerySchema,
  waterIntakeBodySchema,
} from '@/modules/nutrition/infra/http/validation/nutrition-schemas';

/** O dia da alimentação: GET /nutrition, refeições (/meal-entries), metas (/nutrition-goals) e água (/water-intakes). */

@injectable()
export class GetNutritionDayController {
  constructor(private getNutritionDay: GetNutritionDayUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = nutritionDayQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    const result = await this.getNutritionDay.execute({ userId: req.user!.sub, date: query.data.date ?? today() });
    res.status(200).json(NutritionDayPresenter.toHTTP(result.value));
  }
}

@injectable()
export class AddMealEntryController {
  constructor(private addMealEntry: AddMealEntryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = mealEntryBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const result = await this.addMealEntry.execute({ userId: req.user!.sub, ...body.data });
    if (result.isLeft()) {
      // Alimento de outro usuário responde como se não existisse
      res.status(400).json({ message: result.value.message, errors: { foodId: [result.value.message] } });
      return;
    }

    res.status(201).json({ entry: MealEntryPresenter.toHTTP(result.value.entry) });
  }
}

@injectable()
export class EditMealEntryController {
  constructor(private editMealEntry: EditMealEntryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    const body = mealEntryPatchSchema.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json(validationError((params.error ?? body.error)!));
      return;
    }

    const result = await this.editMealEntry.execute({ userId: req.user!.sub, entryId: params.data.id, ...body.data });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(200).json({ entry: MealEntryPresenter.toHTTP(result.value.entry) });
  }
}

@injectable()
export class DeleteMealEntryController {
  constructor(private deleteMealEntry: DeleteMealEntryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteMealEntry.execute({ userId: req.user!.sub, entryId: params.data.id });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}

@injectable()
export class SetNutritionGoalsController {
  constructor(private setNutritionGoals: SetNutritionGoalsUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = nutritionGoalsBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const { goals } = (await this.setNutritionGoals.execute({ userId: req.user!.sub, goals: body.data })).value;
    res.status(200).json({ goals });
  }
}

@injectable()
export class AddWaterIntakeController {
  constructor(private addWaterIntake: AddWaterIntakeUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = waterIntakeBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json(validationError(body.error));
      return;
    }

    const { intake } = (await this.addWaterIntake.execute({ userId: req.user!.sub, ...body.data })).value;
    res.status(201).json({ intake: WaterIntakePresenter.toHTTP(intake) });
  }
}

@injectable()
export class DeleteWaterIntakeController {
  constructor(private deleteWaterIntake: DeleteWaterIntakeUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteWaterIntake.execute({ userId: req.user!.sub, intakeId: params.data.id });
    if (result.isLeft()) {
      res.status(404).json({ message: result.value.message });
      return;
    }

    res.status(204).send();
  }
}

@injectable()
export class GetNutritionHistoryController {
  constructor(private getNutritionHistory: GetNutritionHistoryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = nutritionHistoryQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json(validationError(query.error));
      return;
    }

    const { days, goals } = (await this.getNutritionHistory.execute({ userId: req.user!.sub, ...query.data })).value;
    res.status(200).json({
      days: days.map((day) => ({ date: toDayString(day.date), ...day.totals, entries: day.entries, waterMl: day.waterMl })),
      goals,
    });
  }
}
