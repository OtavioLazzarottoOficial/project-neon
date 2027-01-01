import type { PlanExercise, WorkoutPlan } from '@/features/fitness/types'
import { formatDistance, formatDuration, formatWeight } from '@/features/fitness/utils/units'
import { formatWeekdays } from '@/utils/weekdays'

/** "3 × 12 · 40 kg", "12, 10, 8, 8 · 40 a 70 kg" (séries diferentes) ou "20 min · 3 km" */
export function describePlanExercise(exercise: PlanExercise) {
  if (exercise.kind === 'CARDIO') {
    const parts = [
      exercise.durationSeconds !== null && formatDuration(exercise.durationSeconds),
      exercise.distanceMeters !== null && formatDistance(exercise.distanceMeters),
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(' · ') : 'Cardio'
  }
  const reps = exercise.sets.map((set) => set.reps)
  const volume = reps.every((value) => value === reps[0]) ? `${reps.length} × ${reps[0]}` : reps.join(', ')
  const weights = exercise.sets.flatMap((set) => (set.weight ? [set.weight] : []))
  if (weights.length === 0) return volume
  const [min, max] = [Math.min(...weights), Math.max(...weights)]
  return `${volume} · ${min === max ? formatWeight(min) : `${formatWeight(min).replace(/ kg$/, '')} a ${formatWeight(max)}`}`
}

/** "Seg, Qui" ou "Sem dia fixo" */
export function describePlanDays(plan: WorkoutPlan) {
  return plan.weekdays.length > 0 ? formatWeekdays(plan.weekdays) : 'Sem dia fixo'
}

/** Fichas marcadas para o dia da semana (0 = domingo). */
export function plansForWeekday(plans: WorkoutPlan[], weekday: number) {
  return plans.filter((plan) => plan.weekdays.includes(weekday))
}
