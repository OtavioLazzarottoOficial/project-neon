import type { ReactNode } from 'react'
import { LogoMark } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { brand } from '@/config/brand'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  title: string
  description: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** As camadas do símbolo, sem o quadrado: o desenho grande e apagado do fundo. */
function LayersGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="5 5 22 22" fill="none" aria-hidden className={cn('pointer-events-none absolute text-brand-foreground', className)}>
      <path d="M16 7 25 12l-9 5-9-5 9-5Z" fill="currentColor" />
      <path d="m7 16.5 9 5 9-5" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d="m7 20.5 9 5 9-5" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Moldura das páginas de acesso (login, cadastro, recuperação de senha): fundo na cor de marca com o
 * símbolo grande e apagado, e um cartão dividido: a marca à esquerda e o formulário à direita.
 * No celular, só o formulário, com o símbolo e o nome em cima.
 */
export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-svh items-center justify-center bg-brand p-4 sm:p-8">
      {/* Camada própria com overflow-clip: corta os desenhos sem deixar a página rolar para os lados */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-clip">
        <LayersGlyph className="-top-40 -left-40 size-[36rem] -rotate-12 opacity-[0.06]" />
        <LayersGlyph className="-right-32 -bottom-48 size-[42rem] rotate-12 opacity-[0.05]" />
      </div>
      <ThemeToggle className="absolute top-4 right-4 z-10" />

      <div className="relative z-10 w-full max-w-4xl rounded-[1.75rem] border border-brand-foreground/15 bg-brand-foreground/5 p-2 shadow-2xl backdrop-blur-sm">
        <div className="grid md:min-h-[34rem] md:grid-cols-[1.1fr_1fr]">
          <section className="hidden flex-col items-center justify-center gap-5 p-10 text-center text-brand-foreground md:flex">
            <LogoMark inverted className="size-20 rounded-2xl" />
            <div className="grid gap-2">
              <p className="font-heading text-6xl font-semibold tracking-tight">{brand.name}</p>
              <p className="text-lg text-brand-foreground/75">{brand.tagline}</p>
            </div>
          </section>

          <section className="flex flex-col justify-center gap-6 rounded-[1.25rem] bg-card px-6 py-10 text-card-foreground sm:px-10">
            <div className="flex flex-col items-center gap-3 text-center">
              <LogoMark className="size-11" />
              {/* Sem o painel da esquerda (celular), o nome aparece aqui */}
              <p className="-mt-1 font-heading text-sm font-semibold text-muted-foreground md:hidden">{brand.name}</p>
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              <div className="text-sm text-muted-foreground">{description}</div>
            </div>
            {children}
            {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
          </section>
        </div>
      </div>
    </main>
  )
}
