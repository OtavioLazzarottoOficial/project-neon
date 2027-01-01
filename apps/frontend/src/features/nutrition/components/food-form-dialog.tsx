import { zodResolver } from '@hookform/resolvers/zod'
import { AxiosError } from 'axios'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createFood } from '@/features/nutrition/api/create-food'
import { updateFood } from '@/features/nutrition/api/update-food'
import { type Food, type FoodGroup, foodGroupSchema } from '@/features/nutrition/types'
import { FOOD_GROUPS } from '@/features/nutrition/utils/labels'
import { formatKcal, parseDecimal, toDecimalInput } from '@/features/nutrition/utils/nutrients'
import { getApiErrorMessage } from '@/lib/api-client'

const amount = (max: number, label: string) =>
  z.string().refine((text) => {
    const value = parseDecimal(text)
    return value !== null && value >= 0 && value <= max
  }, `${label} de 0 a ${max}.`)

const foodFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome ao alimento.').max(80, 'Use no máximo 80 caracteres.'),
    group: foodGroupSchema,
    calories: amount(900, 'Calorias'),
    protein: amount(100, 'Gramas'),
    carbs: amount(100, 'Gramas'),
    fat: amount(100, 'Gramas'),
    servingName: z.string().trim().max(30, 'Use no máximo 30 caracteres.'),
    servingGrams: z.string().trim(),
  })
  .refine((data) => (parseDecimal(data.protein) ?? 0) + (parseDecimal(data.carbs) ?? 0) + (parseDecimal(data.fat) ?? 0) <= 100, {
    message: 'Proteína, carboidrato e gordura passam de 100 g em 100 g.',
    path: ['fat'],
  })
  .refine((data) => !data.servingName || /^\d+$/.test(data.servingGrams) && Number(data.servingGrams) >= 1 && Number(data.servingGrams) <= 2000, {
    message: 'Quantos gramas tem a porção?',
    path: ['servingGrams'],
  })

type FoodForm = z.infer<typeof foodFormSchema>

interface FoodFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Alimento a editar; sem ele, cria um novo. */
  food?: Food
  /** Nome já preenchido num novo (o que foi buscado e não achou). */
  defaultName?: string
  defaultGroup?: FoodGroup
  onSaved: (food: Food) => Promise<void> | void
}

/** Modal para criar ou editar um alimento: valores de 100 g (da embalagem) e uma porção opcional. */
export function FoodFormDialog(props: FoodFormDialogProps) {
  const { open, onOpenChange, food } = props

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{food ? 'Editar alimento' : 'Novo alimento'}</DialogTitle>
          <DialogDescription>
            {food
              ? 'O que você já registrou nas refeições continua com os valores antigos.'
              : 'Copie os valores da tabela nutricional da embalagem, convertidos para 100 g.'}
          </DialogDescription>
        </DialogHeader>
        {open && <FoodFormContent {...props} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function FoodFormContent({ food, defaultName = '', defaultGroup = 'OTHER', onSaved, onDone }: FoodFormDialogProps & { onDone: () => void }) {
  const form = useForm<FoodForm>({
    resolver: zodResolver(foodFormSchema),
    defaultValues: {
      name: food?.name ?? defaultName,
      group: food?.group ?? defaultGroup,
      calories: food ? toDecimalInput(food.calories) : '',
      protein: food ? toDecimalInput(food.protein) : '',
      carbs: food ? toDecimalInput(food.carbs) : '',
      fat: food ? toDecimalInput(food.fat) : '',
      servingName: food?.serving?.name ?? '',
      servingGrams: food?.serving ? String(food.serving.grams) : '',
    },
  })
  const { isSubmitting } = form.formState
  const [protein, carbs, fat] = useWatch({ control: form.control, name: ['protein', 'carbs', 'fat'] })
  // Conta de referência (4 kcal por grama de proteína e carboidrato, 9 de gordura), para pegar erro de digitação
  const estimate = (parseDecimal(protein) ?? 0) * 4 + (parseDecimal(carbs) ?? 0) * 4 + (parseDecimal(fat) ?? 0) * 9

  async function onSubmit(data: FoodForm) {
    const body = {
      name: data.name.trim(),
      group: data.group,
      calories: parseDecimal(data.calories) ?? 0,
      protein: parseDecimal(data.protein) ?? 0,
      carbs: parseDecimal(data.carbs) ?? 0,
      fat: parseDecimal(data.fat) ?? 0,
      serving: data.servingName ? { name: data.servingName.trim(), grams: Number(data.servingGrams) } : null,
    }
    let saved: Food
    try {
      saved = food ? await updateFood(food.id, body) : await createFood(body)
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        form.setError('name', { message: 'Você já tem um alimento com esse nome.' })
      } else {
        form.setError('root', { message: getApiErrorMessage(error) })
      }
      return
    }

    await onSaved(saved)
    toast.success(food ? 'Alimento atualizado.' : 'Alimento criado.')
    onDone()
  }

  const rootError = form.formState.errors.root?.message
  const numberField = (name: 'calories' | 'protein' | 'carbs' | 'fat', label: string, unit: string) => (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className="gap-1.5">
          <FieldLabel htmlFor={`food-${name}`}>{label}</FieldLabel>
          <div className="relative">
            <Input {...field} id={`food-${name}`} inputMode="decimal" className="pr-10 text-right tabular-nums" aria-invalid={fieldState.invalid} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>
          </div>
          {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )

  return (
    <form
      onSubmit={(event) => {
        // O modal pode abrir de dentro de outro formulário: o envio não pode subir pelo portal
        event.stopPropagation()
        void form.handleSubmit(onSubmit)(event)
      }}
      noValidate
    >
      <FieldGroup>
        {rootError && (
          <Alert variant="destructive">
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        )}

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="food-name">Nome</FieldLabel>
              <Input {...field} id="food-name" maxLength={80} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="group"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="food-group">Grupo</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="food-group" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FOOD_GROUPS.map((group) => (
                    <SelectItem key={group.value} value={group.value}>
                      {group.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <FieldSet>
          <FieldLegend variant="label">Em 100 g</FieldLegend>
          <div className="grid grid-cols-2 gap-3">
            {numberField('calories', 'Calorias', 'kcal')}
            {numberField('protein', 'Proteína', 'g')}
            {numberField('carbs', 'Carboidrato', 'g')}
            {numberField('fat', 'Gordura', 'g')}
          </div>
          {estimate > 0 && (
            <FieldDescription>Pelas macros, daria cerca de {formatKcal(estimate)}.</FieldDescription>
          )}
        </FieldSet>

        <FieldSet>
          <FieldLegend variant="label">Porção (opcional)</FieldLegend>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <Controller
              name="servingName"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="food-serving-name" className="sr-only">
                    Nome da porção
                  </FieldLabel>
                  <Input {...field} id="food-serving-name" placeholder="Ex.: fatia, scoop, unidade" maxLength={30} />
                  {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="servingGrams"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="food-serving-grams" className="sr-only">
                    Gramas da porção
                  </FieldLabel>
                  <div className="relative">
                    <Input {...field} id="food-serving-grams" inputMode="numeric" className="pr-8 text-right tabular-nums" aria-invalid={fieldState.invalid} />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">g</span>
                  </div>
                  {fieldState.invalid && <FieldError className="text-xs" errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>
          <FieldDescription>Para registrar por porção em vez de gramas.</FieldDescription>
        </FieldSet>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}
