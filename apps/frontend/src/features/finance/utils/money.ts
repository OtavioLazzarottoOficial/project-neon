const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const compactCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** 500000 → "R$ 5 mil" (para eixos de gráfico, onde não cabe o valor inteiro) */
export function formatMoneyCompact(cents: number) {
  return compactCurrency.format(cents / 100)
}

/** 45090 → "R$ 450,90" */
export function formatMoney(cents: number) {
  return currency.format(cents / 100)
}

/**
 * Lê o que a pessoa digitou no campo de valor e devolve centavos.
 * Aceita "450,90", "1.234,56", "R$ 10" e "10.5". Devolve null se não for um número.
 */
export function parseMoney(input: string): number | null {
  let value = input.replace(/R\$|\s/g, '')
  if (!value) return null

  if (value.includes(',')) {
    // Formato brasileiro: ponto separa milhar, vírgula separa centavos
    value = value.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(value)) {
    // "1.234" sem vírgula: ponto de milhar
    value = value.replace(/\./g, '')
  }

  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  return Math.round(Number(value) * 100)
}

/** Como `parseMoney`, mas aceita sinal de menos na frente ("-150,00"). */
export function parseSignedMoney(input: string): number | null {
  const trimmed = input.trim()
  const negative = /^[-−]/.test(trimmed)
  const cents = parseMoney(negative ? trimmed.slice(1) : trimmed)
  if (cents === null) return null
  return negative ? -cents : cents
}

/** 45090 → "450,90", para preencher o campo ao editar. */
export function toMoneyInput(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
