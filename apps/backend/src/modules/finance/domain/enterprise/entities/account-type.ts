/** Tipo da conta. Cartão de crédito fica negativo com os gastos; pagar a fatura é uma transferência. */
export enum AccountType {
  CHECKING = 'CHECKING',
  SAVINGS = 'SAVINGS',
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  INVESTMENT = 'INVESTMENT',
}

export const ACCOUNT_TYPES = Object.values(AccountType);
