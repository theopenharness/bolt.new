import { env } from 'node:process';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { createOllama } from 'ai-sdk-ollama';
import type { AIProvider } from '~/lib/llm/provider';

const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434';
const DEFAULT_OLLAMA_MODEL = 'qwen2.5-coder:7b';
const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini';

export function getOllamaModel(cloudflareEnv: Env) {
  const baseURL = env.OLLAMA_BASE_URL || cloudflareEnv.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL;
  const model = env.OLLAMA_MODEL || cloudflareEnv.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL;
  const apiKey = env.OLLAMA_API_KEY || cloudflareEnv.OLLAMA_API_KEY;
  const ollama = createOllama({ baseURL, ...(apiKey ? { apiKey } : {}) });

  return ollama(model);
}

export function getOpenRouterModel(cloudflareEnv: Env) {
  const apiKey = env.OPENROUTER_API_KEY || cloudflareEnv.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('Set OPENROUTER_API_KEY to use the OpenRouter provider.');
  }

  const baseURL = env.OPENROUTER_BASE_URL || cloudflareEnv.OPENROUTER_BASE_URL || DEFAULT_OPENROUTER_BASE_URL;
  const model = env.OPENROUTER_MODEL || cloudflareEnv.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
  const openrouter = createOpenRouter({ apiKey, baseURL });

  return openrouter(model);
}

export function getLanguageModel(provider: AIProvider, cloudflareEnv: Env) {
  return provider === 'openrouter' ? getOpenRouterModel(cloudflareEnv) : getOllamaModel(cloudflareEnv);
}
