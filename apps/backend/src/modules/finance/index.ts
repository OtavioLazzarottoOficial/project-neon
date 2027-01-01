/**
 * Interface pública do módulo finance (lançamentos, categorias, contas, recorrências e limites).
 * Outros módulos e a infra compartilhada importam só daqui, nunca dos arquivos internos.
 */
export { registerFinanceModule } from '@/modules/finance/container';
export { createFinanceRoutes } from '@/modules/finance/infra/http/routes';
