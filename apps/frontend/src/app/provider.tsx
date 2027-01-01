import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { THEME_STORAGE_KEY } from '@/lib/theme'

/** Tudo que envolve a aplicação inteira: tema (escuro por padrão) e avisos. */
export function AppProvider({ children }: { children: ReactNode }) {
  return (
    // Põe a classe "dark" no <html>; guarda a escolha no navegador e evita o "piscar" claro ao abrir
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey={THEME_STORAGE_KEY}>
      {children}
      <Toaster richColors />
    </ThemeProvider>
  )
}
