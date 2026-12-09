export interface ModelEnvironment {
  OLLAMA_ENABLED?: string;
  OLLAMA_ENDPOINT?: string;
  OLLAMA_BASE_URL?: string;
  OLLAMA_MODEL?: string;
  OLLAMA_API_KEY?: string;
  OPENROUTER_BASE_URL?: string;
  OPENROUTER_MODEL?: string;
  OPENROUTER_API_KEY?: string;
}

export interface OllamaSettings {
  baseURL: string;
  model: string;
  apiKey?: string;
}

export interface OpenRouterSettings {
  baseURL: string;
  model: string;
  apiKey: string;
}

export const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434';
export const DEFAULT_OLLAMA_MODEL = 'qwen2.5-coder:7b';
export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
export const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini';

export function isOllamaEnabled(processEnv: ModelEnvironment, cloudflareEnv: ModelEnvironment): boolean {
  const value = processEnv.OLLAMA_ENABLED ?? cloudflareEnv.OLLAMA_ENABLED;

  if (value === undefined) {
    return true;
  }

  return !['false', '0', 'off', 'no'].includes(value.trim().toLowerCase());
}

export function applyModelEnvironment(
  target: Record<string, string | undefined>,
  fileEnv: Record<string, string | undefined>,
): void {
  for (const [key, value] of Object.entries(fileEnv)) {
    if (
      (key.startsWith('OLLAMA_') || key.startsWith('OPENROUTER_')) &&
      value !== undefined &&
      target[key] === undefined
    ) {
      target[key] = value;
    }
  }
}

export function resolveOllamaSettings(processEnv: ModelEnvironment, cloudflareEnv: ModelEnvironment): OllamaSettings {
  return {
    baseURL:
      processEnv.OLLAMA_BASE_URL ||
      processEnv.OLLAMA_ENDPOINT ||
      cloudflareEnv.OLLAMA_BASE_URL ||
      cloudflareEnv.OLLAMA_ENDPOINT ||
      DEFAULT_OLLAMA_BASE_URL,
    model: processEnv.OLLAMA_MODEL || cloudflareEnv.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL,
    apiKey: processEnv.OLLAMA_API_KEY || cloudflareEnv.OLLAMA_API_KEY,
  };
}

export function resolveOpenRouterSettings(
  processEnv: ModelEnvironment,
  cloudflareEnv: ModelEnvironment,
): OpenRouterSettings {
  const apiKey = processEnv.OPENROUTER_API_KEY || cloudflareEnv.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('Set OPENROUTER_API_KEY to use the OpenRouter provider.');
  }

  return {
    apiKey,
    baseURL: processEnv.OPENROUTER_BASE_URL || cloudflareEnv.OPENROUTER_BASE_URL || DEFAULT_OPENROUTER_BASE_URL,
    model: processEnv.OPENROUTER_MODEL || cloudflareEnv.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL,
  };
}
