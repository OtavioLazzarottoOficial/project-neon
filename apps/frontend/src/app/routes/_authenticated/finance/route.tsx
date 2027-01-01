import { createFileRoute } from '@tanstack/react-router'
import { FinanceLayout } from '@/features/finance/components/finance-layout'

/** Layout da seção Finanças (/finance/...): abas do módulo em cima de cada tela. */
export const Route = createFileRoute('/_authenticated/finance')({
  component: FinanceLayout,
})
