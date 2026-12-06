import { env } from 'node:process';
import { createOllama } from 'ai-sdk-ollama';

const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434';
const DEFAULT_OLLAMA_MODEL = 'qwen2.5-coder:7b';

export function getOllamaModel(cloudflareEnv: Env) {
  const baseURL = env.OLLAMA_BASE_URL || cloudflareEnv.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL;
  const model = env.OLLAMA_MODEL || cloudflareEnv.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL;
  const apiKey = env.OLLAMA_API_KEY || cloudflareEnv.OLLAMA_API_KEY;
  const ollama = createOllama({ baseURL, ...(apiKey ? { apiKey } : {}) });

  return ollama(model);
}
