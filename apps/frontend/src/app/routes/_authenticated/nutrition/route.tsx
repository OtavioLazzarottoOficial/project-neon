import { createFileRoute } from '@tanstack/react-router'
import { NutritionLayout } from '@/features/nutrition/components/nutrition-layout'

/** Seção Alimentação: abas (Diário, Alimentos) e a tela escolhida. */
export const Route = createFileRoute('/_authenticated/nutrition')({
  component: NutritionLayout,
})
