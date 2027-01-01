import { createFileRoute } from '@tanstack/react-router'
import { FitnessLayout } from '@/features/fitness/components/fitness-layout'

/** Seção Academia: abas (Fichas, Histórico, Evolução) e a tela escolhida. */
export const Route = createFileRoute('/_authenticated/fitness')({
  component: FitnessLayout,
})
