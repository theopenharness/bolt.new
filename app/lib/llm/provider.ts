export const AI_PROVIDERS = ['ollama', 'openrouter'] as const;

export type AIProvider = (typeof AI_PROVIDERS)[number];

export function isAIProvider(value: unknown): value is AIProvider {
  return AI_PROVIDERS.includes(value as AIProvider);
}

export function resolveAIProvider(value: unknown, ollamaEnabled = true): AIProvider | undefined {
  if (value === undefined) {
    return ollamaEnabled ? 'ollama' : 'openrouter';
  }

  if (!isAIProvider(value) || (value === 'ollama' && !ollamaEnabled)) {
    return undefined;
  }

  return value;
}
