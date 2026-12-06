import { env } from 'node:process';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { createOllama } from 'ai-sdk-ollama';
import { resolveOllamaSettings, resolveOpenRouterSettings, type ModelEnvironment } from '~/lib/llm/environment';
import type { AIProvider } from '~/lib/llm/provider';

export function getOllamaModel(cloudflareEnv: ModelEnvironment) {
  const settings = resolveOllamaSettings(getProcessModelEnvironment(), cloudflareEnv);
  const ollama = createOllama({
    baseURL: settings.baseURL,
    ...(settings.apiKey ? { apiKey: settings.apiKey } : {}),
  });

  return ollama(settings.model);
}

export function getOpenRouterModel(cloudflareEnv: ModelEnvironment) {
  const settings = resolveOpenRouterSettings(getProcessModelEnvironment(), cloudflareEnv);
  const openrouter = createOpenRouter({ apiKey: settings.apiKey, baseURL: settings.baseURL });

  return openrouter(settings.model);
}

export function getLanguageModel(provider: AIProvider, cloudflareEnv: ModelEnvironment) {
  return provider === 'openrouter' ? getOpenRouterModel(cloudflareEnv) : getOllamaModel(cloudflareEnv);
}

function getProcessModelEnvironment(): ModelEnvironment {
  return {
    OLLAMA_ENDPOINT: env.OLLAMA_ENDPOINT,
    OLLAMA_BASE_URL: env.OLLAMA_BASE_URL,
    OLLAMA_MODEL: env.OLLAMA_MODEL,
    OLLAMA_API_KEY: env.OLLAMA_API_KEY,
    OPENROUTER_BASE_URL: env.OPENROUTER_BASE_URL,
    OPENROUTER_MODEL: env.OPENROUTER_MODEL,
    OPENROUTER_API_KEY: env.OPENROUTER_API_KEY,
  };
}
