import { describe, it, expect } from 'vitest';
import factory from '../cloudflare.config';

/**
 * Verificación de la arquitectura multiambiente:
 * cada ambiente debe resolver su propio Worker, base D1 y variables.
 */

type AnyConfig = Record<string, any>;

async function resolveWorker(mode: string | undefined): AnyConfig {
  const config = await (factory as any)({ mode, isPreview: false });
  return config.worker;
}

const EXPECTED_D1_IDS: Record<string, string> = {
  'findit-ai-db-dev': '92d4f582-c96c-4153-a5fc-9ec2b9fe72a9',
  'findit-ai-db-qa': 'e5cb0986-b93b-4804-b6f4-68a626cdd56b',
  'findit-ai-db-prod': '134eb1f9-82a4-4857-85b1-572b113be6c3',
};

describe('cloudflare.config multiambiente', () => {
  it('mode development → Worker findit-ai-dev, D1 findit-ai-db-dev, ENVIRONMENT development, LOG_LEVEL debug', async () => {
    const w = await resolveWorker('development');
    expect(w.name).toBe('findit-ai-dev');
    expect(w.env.DB.name).toBe('findit-ai-db-dev');
    expect(w.env.DB.id).toBe(EXPECTED_D1_IDS['findit-ai-db-dev']);
    expect(JSON.stringify(w.env)).toContain('"development"');
    expect(JSON.stringify(w.env)).toContain('"debug"');
  });

  it('mode undefined (default) → development', async () => {
    const w = await resolveWorker(undefined);
    expect(w.name).toBe('findit-ai-dev');
    expect(w.env.DB.name).toBe('findit-ai-db-dev');
  });

  it('mode qa → Worker findit-ai-qa, D1 findit-ai-db-qa, ENVIRONMENT qa, LOG_LEVEL info', async () => {
    const w = await resolveWorker('qa');
    expect(w.name).toBe('findit-ai-qa');
    expect(w.env.DB.name).toBe('findit-ai-db-qa');
    expect(w.env.DB.id).toBe(EXPECTED_D1_IDS['findit-ai-db-qa']);
    expect(JSON.stringify(w.env)).toContain('"qa"');
    expect(JSON.stringify(w.env)).toContain('"info"');
  });

  it('mode production → Worker findit-ai-prod, D1 findit-ai-db-prod, ENVIRONMENT production, LOG_LEVEL warn', async () => {
    const w = await resolveWorker('production');
    expect(w.name).toBe('findit-ai-prod');
    expect(w.env.DB.name).toBe('findit-ai-db-prod');
    expect(w.env.DB.id).toBe(EXPECTED_D1_IDS['findit-ai-db-prod']);
    expect(JSON.stringify(w.env)).toContain('"production"');
    expect(JSON.stringify(w.env)).toContain('"warn"');
  });

  it('los tres ambientes usan binding DB y UUID distintos', async () => {
    const [dev, qa, prod] = await Promise.all([
      resolveWorker('development'),
      resolveWorker('qa'),
      resolveWorker('production'),
    ]);
    const ids = [dev.env.DB.id, qa.env.DB.id, prod.env.DB.id];
    expect(new Set(ids).size).toBe(3);
    for (const w of [dev, qa, prod]) {
      expect(w.env.DB).toBeTruthy();
      expect(w.env.ASSETS).toBeTruthy();
    }
  });

  it('entrypoint y enrutado de assets se conservan', async () => {
    const w = await resolveWorker('development');
    expect(w.entrypoint).toBe('src/index.ts');
    expect(w.assets.runWorkerFirst).toContain('/api/*');
    expect(w.assets.notFoundHandling).toBe('single-page-application');
  });
});
