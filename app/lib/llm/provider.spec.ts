import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { AI_PROVIDERS, isAIProvider, resolveAIProvider } from './provider';

describe('AI provider selection', () => {
  it('accepts every supported provider', () => {
    fc.assert(
      fc.property(fc.constantFrom(...AI_PROVIDERS), (provider) => {
        expect(isAIProvider(provider)).toBe(true);
        expect(resolveAIProvider(provider)).toBe(provider);
      }),
    );
  });

  it('defaults omitted selections to Ollama and rejects all other unsupported values', () => {
    expect(resolveAIProvider(undefined)).toBe('ollama');

    fc.assert(
      fc.property(
        fc.anything().filter((value) => value !== undefined && !isAIProvider(value)),
        (value) => {
          expect(resolveAIProvider(value)).toBeUndefined();
        },
      ),
    );
  });
});
