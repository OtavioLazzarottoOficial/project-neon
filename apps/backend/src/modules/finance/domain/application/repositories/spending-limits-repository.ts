/** Limites de gastos que valem para um mês, em centavos (null = sem limite). */
export interface MonthSpendingLimits {
  /** Limite de todo mês. */
  default: number | null;
  /** Limite só deste mês, no lugar do de todo mês. */
  month: number | null;
}

/** Limite de gastos total do mês: um valor para todo mês e, se quiser, outro para um mês específico. */
export abstract class SpendingLimitsRepository {
  abstract findForMonth(userId: string, month: string): Promise<MonthSpendingLimits>;
  /** null tira o limite de todo mês. */
  abstract setDefault(userId: string, amount: number | null): Promise<void>;
  /** null tira o limite do mês (volta a valer o de todo mês). */
  abstract setForMonth(userId: string, month: string, amount: number | null): Promise<void>;
}
