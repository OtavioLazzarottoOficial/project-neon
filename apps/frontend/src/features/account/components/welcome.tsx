import { formatDayLong } from '@/utils/day'

function greeting(hour: number) {
  if (hour < 5) return 'Boa noite'
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

interface WelcomeProps {
  name: string
  /** Dia ("2026-12-29") e hora (0 a 23) de quando a tela abriu, no fuso de quem usa. */
  day: string
  hour: number
}

/** Saudação da tela Hoje: "Bom dia, Otavio!" e a data. Os dados da conta ficam no modal "Meus dados". */
export function Welcome({ name, day, hour }: WelcomeProps) {
  const firstName = name.trim().split(/\s+/)[0]

  return (
    <div>
      <h1 className="text-xl font-semibold">
        {greeting(hour)}, {firstName}!
      </h1>
      <p className="text-muted-foreground first-letter:uppercase">{formatDayLong(day)}</p>
    </div>
  )
}
