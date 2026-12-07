import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { createOllama } from 'ai-sdk-ollama';
import { resolveOllamaSettings, resolveOpenRouterSettings, type ModelEnvironment } from '~/lib/llm/environment';
import type { AIProvider } from '~/lib/llm/provider';

export function getOllamaModel(cloudflareEnv: ModelEnvironment) {
  const settings = resolveOllamaSettings({}, cloudflareEnv);
  const ollama = createOllama({
    baseURL: settings.baseURL,
    ...(settings.apiKey ? { apiKey: settings.apiKey } : {}),
  });

  return ollama(settings.model);
}

export function getOpenRouterModel(cloudflareEnv: ModelEnvironment) {
  const settings = resolveOpenRouterSettings({}, cloudflareEnv);
  const openrouter = createOpenRouter({ apiKey: settings.apiKey, baseURL: settings.baseURL });

  return openrouter(settings.model);
}

export function getLanguageModel(provider: AIProvider, cloudflareEnv: ModelEnvironment) {
  return provider === 'openrouter' ? getOpenRouterModel(cloudflareEnv) : getOllamaModel(cloudflareEnv);
}
