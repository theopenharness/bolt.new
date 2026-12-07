import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getOllamaModel, getOpenRouterModel } from './model';

const modelId = fc.uuid();

describe('Worker model configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses Ollama Worker bindings even when Node process settings conflict', () => {
    fc.assert(
      fc.property(modelId, modelId, (workerModel, processModel) => {
        vi.stubEnv('OLLAMA_MODEL', `process-${processModel}`);

        const model = getOllamaModel({ OLLAMA_MODEL: `worker-${workerModel}` });

        expect(model.modelId).toBe(`worker-${workerModel}`);
      }),
    );
  });

  it('uses OpenRouter Worker bindings even when Node process settings conflict', () => {
    fc.assert(
      fc.property(modelId, modelId, modelId, (workerModel, processModel, apiKey) => {
        vi.stubEnv('OPENROUTER_MODEL', `process/${processModel}`);
        vi.stubEnv('OPENROUTER_API_KEY', `process-${apiKey}`);

        const model = getOpenRouterModel({
          OPENROUTER_MODEL: `worker/${workerModel}`,
          OPENROUTER_API_KEY: `worker-${apiKey}`,
        });

        expect(model.modelId).toBe(`worker/${workerModel}`);
      }),
    );
  });
});
