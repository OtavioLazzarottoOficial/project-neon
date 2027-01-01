import { brand } from '@/config/brand'
import { cn } from '@/lib/utils'

/**
 * Símbolo da marca: camadas empilhadas (as partes do sistema, uma sobre a outra)
 * num quadrado índigo. Não usa letra, para continuar valendo quando o nome mudar.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  // Invertido: quadrado claro e camadas na cor de marca, para usar sobre o fundo de marca
  const square = inverted ? 'fill-brand-foreground' : 'fill-primary'
  const fill = inverted ? 'fill-brand' : 'fill-primary-foreground'
  const stroke = inverted ? 'stroke-brand' : 'stroke-primary-foreground'

  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn('size-8 shrink-0', className)}>
      <rect width="32" height="32" rx="8" className={square} />
      <path d="M16 7 25 12l-9 5-9-5 9-5Z" className={fill} />
      <path
        d="m7 16.5 9 5 9-5"
        className={stroke}
        strokeOpacity={0.75}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m7 20.5 9 5 9-5"
        className={stroke}
        strokeOpacity={0.45}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Símbolo + nome do produto, para o menu e as telas de acesso. */
export function Logo({
  className,
  markClassName,
  inverted,
}: {
  className?: string
  markClassName?: string
  inverted?: boolean
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-heading text-base font-semibold tracking-tight', className)}>
      <LogoMark className={markClassName} inverted={inverted} />
      {brand.name}
    </span>
  )
}
