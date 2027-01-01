import { Eye, EyeOff, type LucideIcon } from 'lucide-react'
import { type ComponentProps, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type InputWithIconProps = ComponentProps<typeof Input> & {
  /** Ícone à esquerda, dentro do campo (ex.: Mail, Lock). */
  icon: LucideIcon
}

/** Campo de texto com um ícone à esquerda. */
export function InputWithIcon({ icon: Icon, className, ...props }: InputWithIconProps) {
  return (
    <div className="relative">
      <Icon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input className={cn('pl-9', className)} {...props} />
    </div>
  )
}

type PasswordInputProps = Omit<ComponentProps<typeof Input>, 'type'> & {
  /** Ícone opcional à esquerda (ex.: Lock). */
  icon?: LucideIcon
}

/** Campo de senha com o botão de olho para mostrar ou esconder o que foi digitado. */
export function PasswordInput({ icon: Icon, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      {Icon && (
        <Icon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      )}
      <Input type={visible ? 'text' : 'password'} className={cn('pr-10', Icon && 'pl-9', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Esconder a senha' : 'Mostrar a senha'}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}
