import type { MuscleGroup } from '@/features/fitness/types'

/** Grupos na ordem de mostrar, com o nome em português. */
export const MUSCLE_GROUPS: { value: MuscleGroup; label: string }[] = [
  { value: 'CHEST', label: 'Peito' },
  { value: 'BACK', label: 'Costas' },
  { value: 'SHOULDERS', label: 'Ombros' },
  { value: 'BICEPS', label: 'Bíceps' },
  { value: 'TRICEPS', label: 'Tríceps' },
  { value: 'FOREARMS', label: 'Antebraço' },
  { value: 'QUADRICEPS', label: 'Quadríceps' },
  { value: 'HAMSTRINGS', label: 'Posterior de coxa' },
  { value: 'GLUTES', label: 'Glúteos' },
  { value: 'CALVES', label: 'Panturrilha' },
  { value: 'ABS', label: 'Abdômen' },
  { value: 'FULL_BODY', label: 'Corpo inteiro' },
  { value: 'CARDIO', label: 'Cardio' },
]

const LABELS = Object.fromEntries(MUSCLE_GROUPS.map((group) => [group.value, group.label])) as Record<MuscleGroup, string>

export const muscleGroupLabel = (group: MuscleGroup) => LABELS[group]
