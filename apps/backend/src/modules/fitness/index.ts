/**
 * Interface pública do módulo fitness (academia: fichas, treinos feitos e evolução da carga).
 * Outros módulos e a infra compartilhada importam só daqui, nunca dos arquivos internos.
 */
export { registerFitnessModule } from '@/modules/fitness/container';
export { createFitnessRoutes } from '@/modules/fitness/infra/http/routes';
