import { type WaterIntake, waterIntakeSchema } from '@/features/nutrition/types'
import { api } from '@/lib/api-client'

/** Registra água bebida (POST /water-intakes). */
export async function addWaterIntake(data: { date: string; ml: number }): Promise<WaterIntake> {
  const response = await api.post('/water-intakes', data)
  return waterIntakeSchema.parse(response.data.intake)
}
