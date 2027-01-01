import { TrendingUp } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProgressChart } from '@/features/fitness/components/progress-chart'
import { StatTile } from '@/components/stat-tile'
import type { ExerciseProgress } from '@/features/fitness/types'
import { formatWeight } from '@/features/fitness/utils/units'
import { formatDayShort } from '@/utils/day'

interface ProgressPageProps {
  exercises: ExerciseProgress[]
  /** Exercício escolhido (nome); sem ele, o primeiro. */
  selected?: string
  onSelect: (name: string) => void
}

const signed = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

/** Evolução da carga: escolha um exercício e veja a maior carga de cada treino. */
export function ProgressPage({ exercises, selected, onSelect }: ProgressPageProps) {
  const progress = exercises.find((item) => item.name === selected) ?? exercises[0]

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Evolução</h1>
          <p className="text-muted-foreground">A maior carga de cada exercício, treino a treino.</p>
        </div>
        {exercises.length > 0 && (
          <Select value={progress.name} onValueChange={onSelect}>
            <SelectTrigger className="w-56" aria-label="Exercício">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {exercises.map((item) => (
                <SelectItem key={item.name} value={item.name}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {!progress ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <TrendingUp className="size-6 text-muted-foreground" />
            <p className="text-muted-foreground">Marque séries com carga nos treinos para ver a evolução aqui.</p>
          </CardContent>
        </Card>
      ) : (
        <ProgressDetails progress={progress} />
      )}
    </div>
  )
}

function ProgressDetails({ progress }: { progress: ExerciseProgress }) {
  const { points } = progress
  const first = points[0]
  const last = points.at(-1)!
  const best = points.reduce((max, point) => (point.weight > max.weight ? point : max), first)
  const gain = last.weight - first.weight

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Última" hint={formatDayShort(last.date)}>
          {formatWeight(last.weight)}
        </StatTile>
        <StatTile label="Recorde" hint={formatDayShort(best.date)}>
          {formatWeight(best.weight)}
        </StatTile>
        <StatTile
          label="Desde o começo"
          hint={points.length > 1 ? `em ${points.length} treinos` : 'só 1 treino'}
          tone={gain > 0 ? 'positive' : undefined}
        >
          {points.length > 1 ? `${signed.format(gain / 1000)} kg` : '—'}
        </StatTile>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{progress.name}</CardTitle>
          <CardDescription>Maior carga de cada dia de treino.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProgressChart progress={progress} />
        </CardContent>
      </Card>

      {/* Os mesmos números em tabela, do mais novo para o mais antigo */}
      <Card>
        <CardHeader>
          <CardTitle>Treinos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dia</TableHead>
                <TableHead className="text-right">Carga</TableHead>
                <TableHead className="text-right">Repetições</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...points].reverse().map((point) => (
                <TableRow key={point.date}>
                  <TableCell>{formatDayShort(point.date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatWeight(point.weight)}</TableCell>
                  <TableCell className="text-right tabular-nums">{point.reps ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  )
}
