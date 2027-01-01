import { WaterIntake } from '@/modules/nutrition/domain/enterprise/entities/water-intake';

export abstract class WaterIntakesRepository {
  abstract findById(id: string): Promise<WaterIntake | null>;
  /** Do dia, na ordem em que foram registrados. */
  abstract findManyByDate(userId: string, date: Date): Promise<WaterIntake[]>;
  /** Total de água de cada dia do período que tem registro. */
  abstract sumByDayBetween(userId: string, from: Date, to: Date): Promise<{ date: Date; ml: number }[]>;
  abstract create(intake: WaterIntake): Promise<void>;
  abstract delete(intake: WaterIntake): Promise<void>;
}
