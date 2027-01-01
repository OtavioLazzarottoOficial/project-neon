/**
 * Interface pública do módulo nutrition (alimentação: alimentos, refeições do dia, metas e água).
 * Outros módulos e a infra compartilhada importam só daqui, nunca dos arquivos internos.
 */
export { registerNutritionModule } from '@/modules/nutrition/container';
export { createNutritionRoutes } from '@/modules/nutrition/infra/http/routes';
