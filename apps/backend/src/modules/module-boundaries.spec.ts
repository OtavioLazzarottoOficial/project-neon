import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Regras entre módulos (src/modules/<nome>), checadas em todo `npm test`:
 * - um módulo não importa de outro módulo;
 * - a parte compartilhada (core, infra) importa de um módulo só pela entrada pública (`@/modules/<nome>`).
 * Testes e helpers de teste ficam de fora: um teste de finanças pode criar um usuário logado.
 */
const SRC = join(import.meta.dirname, '..');
const IMPORT = /(?:from|import)\s*\(?\s*['"](@\/modules\/[^'"]+)['"]/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'generated' ? [] : sourceFiles(path);
    const isTest = /\.(e2e-)?spec\.ts$/.test(entry.name);
    return entry.name.endsWith('.ts') && !isTest ? [path] : [];
  });
}

function violations() {
  const found: string[] = [];
  for (const file of sourceFiles(SRC)) {
    const path = relative(SRC, file);
    const ownModule = path.match(/^modules\/([^/]+)\//)?.[1];
    for (const [, spec] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      const [, target, internal] = spec.match(/^@\/modules\/([^/]+)(\/.*)?$/) ?? [];
      if (ownModule && target !== ownModule) found.push(`${path}: módulo "${ownModule}" importa de "${target}" (${spec})`);
      if (!ownModule && internal) found.push(`${path}: use a entrada pública "@/modules/${target}" em vez de ${spec}`);
    }
  }
  return found;
}

describe('Limites entre módulos', () => {
  it('não há importação proibida entre módulos', () => {
    expect(violations()).toEqual([]);
  });
});
