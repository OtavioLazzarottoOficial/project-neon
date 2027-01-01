import type { InjectionToken } from 'tsyringe';

/**
 * O tsyringe só aceita classes concretas como token na tipagem, mas resolve
 * classes abstratas normalmente em tempo de execução. Isso permite usar as
 * classes abstratas do domínio como token, sem strings, como no NestJS.
 */
export function token<T>(abstractClass: abstract new (...args: never[]) => T) {
  return abstractClass as unknown as InjectionToken<T>;
}
