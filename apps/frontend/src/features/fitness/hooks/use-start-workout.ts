import { useState } from 'react'
import { toast } from 'sonner'
import { startWorkout } from '@/features/fitness/api/start-workout'
import { getApiErrorMessage } from '@/lib/api-client'
import { today } from '@/utils/day'

/**
 * Começa o treino de uma ficha hoje e chama `onOpen` com o id para abrir a tela do treino.
 * Se já houver um treino em andamento, abre esse.
 */
export function useStartWorkout(onOpen: (workoutId: string) => void) {
  const [startingId, setStartingId] = useState<string | null>(null)

  async function start(planId: string) {
    setStartingId(planId)
    try {
      const { id, alreadyStarted } = await startWorkout(planId, today())
      if (alreadyStarted) toast.info('Você já tem um treino em andamento: termine este antes de começar outro.')
      onOpen(id)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setStartingId(null)
    }
  }

  return { start, startingId }
}
