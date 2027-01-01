/**
 * Interface pública do módulo tasks (tarefas do dia a dia).
 * Outros módulos e a infra compartilhada importam só daqui, nunca dos arquivos internos.
 */
export { registerTasksModule } from '@/modules/tasks/container';
export { createTasksRoutes } from '@/modules/tasks/infra/http/routes';
