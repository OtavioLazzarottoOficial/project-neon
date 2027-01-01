import { z } from 'zod';
import { ACCOUNT_TYPES } from '@/modules/finance/domain/enterprise/entities/account-type';
import { CATEGORY_COLORS } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

/** Validações compartilhadas pelas rotas de categorias e lançamentos. */

export { dateSchema, idParamsSchema, monthSchema, validationError } from '@/infra/http/validation/common-schemas';

export const transactionTypeSchema = z.enum([TransactionType.INCOME, TransactionType.EXPENSE]);

export const categoryColorSchema = z.enum(CATEGORY_COLORS);

export const categoryNameSchema = z.string().trim().min(1).max(60);

/** Valor em centavos: inteiro, positivo, até R$ 10 milhões. */
export const amountSchema = z.number().int().positive().max(1_000_000_000);

/** Descrição de lançamento ou recorrência. */
export const descriptionSchema = z.string().trim().min(1).max(200);

/** Dia do mês de uma recorrência (em mês mais curto, cai no último dia). */
export const dayOfMonthSchema = z.number().int().min(1).max(31);

export const accountTypeSchema = z.enum(ACCOUNT_TYPES);

export const accountNameSchema = z.string().trim().min(1).max(60);

/** Saldo em centavos: inteiro, pode ser negativo (cartão), até R$ 10 milhões para cada lado. */
export const balanceSchema = z.number().int().min(-1_000_000_000).max(1_000_000_000);
