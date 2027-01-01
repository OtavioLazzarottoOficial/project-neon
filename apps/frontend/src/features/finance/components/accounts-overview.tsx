import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AccountLabel } from '@/features/finance/components/account-label'
import { BalanceCard } from '@/features/finance/components/balance-card'
import type { Account } from '@/features/finance/types'
import { formatMoney } from '@/features/finance/utils/money'
import { cn } from '@/lib/utils'

/** Topo do painel: o saldo de hoje de todas as contas, em destaque, e o de cada uma ao lado. */
export function AccountsOverview({ accounts }: { accounts: Account[] }) {
  const total = accounts.reduce((sum, account) => sum + account.balance, 0)

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,24rem)_1fr]">
      <BalanceCard
        color="aurora"
        title="Saldo nas contas"
        label="Seu saldo hoje"
        value={total}
        footer={accounts.length === 1 ? '1 conta' : `${accounts.length} contas, já descontando as faturas`}
        action={
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="-mt-1 -mr-2 text-zinc-950 hover:bg-zinc-950/10 hover:text-zinc-950"
          >
            <Link to="/finance/accounts">
              Ver contas
              <ArrowUpRight />
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Suas contas</CardTitle>
          <CardDescription>Saldo de hoje em cada uma.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2.5">
            {accounts.slice(0, 5).map((account) => {
              const owing = account.type === 'CREDIT_CARD' && account.balance < 0
              return (
                <li key={account.id} className="flex items-center justify-between gap-3 text-sm">
                  <AccountLabel account={account} />
                  <span
                    className={cn(
                      'font-medium tabular-nums',
                      !owing && account.balance < 0 && 'text-destructive',
                    )}
                  >
                    {owing ? `Fatura ${formatMoney(-account.balance)}` : formatMoney(account.balance)}
                  </span>
                </li>
              )
            })}
          </ul>
          {accounts.length > 5 && (
            <Link to="/finance/accounts" className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
              Ver as {accounts.length} contas
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
