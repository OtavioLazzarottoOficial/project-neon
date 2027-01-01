import { useEffect, useState } from 'react'
import { formatClock } from '@/features/fitness/utils/units'

interface ElapsedClockProps {
  /** Começo do treino (ISO). */
  startedAt: string
  /** Agora, no momento em que a tela carregou (vem do loader). */
  initialNow: number
}

/** Tempo desde o começo do treino, atualizado a cada segundo. */
export function ElapsedClock({ startedAt, initialNow }: ElapsedClockProps) {
  const [now, setNow] = useState(initialNow)

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  return <span className="tabular-nums">{formatClock((now - Date.parse(startedAt)) / 1000)}</span>
}
