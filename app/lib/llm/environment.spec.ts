import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  applyModelEnvironment,
  DEFAULT_OPENROUTER_BASE_URL,
  DEFAULT_OPENROUTER_MODEL,
  resolveOllamaSettings,
  resolveOpenRouterSettings,
} from './environment';

const nonEmptyString = fc.string({ minLength: 1 });

describe('model environment configuration', () => {
  it('uses process settings before worker settings for OpenRouter', () => {
    fc.assert(
      fc.property(nonEmptyString, nonEmptyString, nonEmptyString, (apiKey, model, baseURL) => {
        expect(
          resolveOpenRouterSettings(
            { OPENROUTER_API_KEY: apiKey, OPENROUTER_MODEL: model, OPENROUTER_BASE_URL: baseURL },
            {
              OPENROUTER_API_KEY: 'worker-key',
              OPENROUTER_MODEL: 'worker-model',
              OPENROUTER_BASE_URL: 'worker-url',
            },
          ),
        ).toEqual({ apiKey, model, baseURL });
      }),
    );
  });

  it('falls back from worker settings to defaults and requires an OpenRouter key', () => {
    fc.assert(
      fc.property(nonEmptyString, nonEmptyString, nonEmptyString, (apiKey, model, baseURL) => {
        expect(
          resolveOpenRouterSettings(
            {},
            { OPENROUTER_API_KEY: apiKey, OPENROUTER_MODEL: model, OPENROUTER_BASE_URL: baseURL },
          ),
        ).toEqual({
          apiKey,
          model,
          baseURL,
        });
      }),
    );

    expect(resolveOpenRouterSettings({}, { OPENROUTER_API_KEY: 'worker-key' })).toEqual({
      apiKey: 'worker-key',
      baseURL: DEFAULT_OPENROUTER_BASE_URL,
      model: DEFAULT_OPENROUTER_MODEL,
    });
    expect(() => resolveOpenRouterSettings({}, {})).toThrow('OPENROUTER_API_KEY');
  });

  it('resolves Ollama endpoint, model, and optional key with process then worker precedence', () => {
    fc.assert(
      fc.property(nonEmptyString, nonEmptyString, nonEmptyString, (baseURL, model, apiKey) => {
        expect(
          resolveOllamaSettings(
            { OLLAMA_BASE_URL: baseURL, OLLAMA_MODEL: model, OLLAMA_API_KEY: apiKey },
            { OLLAMA_BASE_URL: 'worker-url', OLLAMA_MODEL: 'worker-model', OLLAMA_API_KEY: 'worker-key' },
          ),
        ).toEqual({ baseURL, model, apiKey });
      }),
    );

    fc.assert(
      fc.property(nonEmptyString, (endpoint) => {
        expect(resolveOllamaSettings({ OLLAMA_ENDPOINT: endpoint }, {})).toMatchObject({ baseURL: endpoint });
        expect(resolveOllamaSettings({}, { OLLAMA_ENDPOINT: endpoint })).toMatchObject({ baseURL: endpoint });
      }),
    );
  });

  it('loads only missing Ollama/OpenRouter environment values from dotenv', () => {
    fc.assert(
      fc.property(nonEmptyString, nonEmptyString, nonEmptyString, (processKey, dotenvKey, unrelatedValue) => {
        const target: Record<string, string | undefined> = { OPENROUTER_API_KEY: processKey };

        applyModelEnvironment(target, {
          OPENROUTER_API_KEY: dotenvKey,
          OLLAMA_MODEL: dotenvKey,
          VITE_PUBLIC_VALUE: unrelatedValue,
        });

        expect(target.OPENROUTER_API_KEY).toBe(processKey);
        expect(target.OLLAMA_MODEL).toBe(dotenvKey);
        expect(target.VITE_PUBLIC_VALUE).toBeUndefined();
      }),
    );
  });
});
