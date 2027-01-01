/**
 * Interface pública do módulo identity (usuários, login, sessões e senha).
 * Outros módulos e a infra compartilhada importam só daqui, nunca dos arquivos internos.
 */
export { registerIdentityModule } from '@/modules/identity/container';
export { createAuthMiddleware, createIdentityRoutes } from '@/modules/identity/infra/http/routes';
export { Roles } from '@/modules/identity/domain/enterprise/entities/user';
