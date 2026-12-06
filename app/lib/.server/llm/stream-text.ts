import { streamText as _streamText, convertToModelMessages, type UIMessage } from 'ai';
import { getLanguageModel } from '~/lib/.server/llm/model';
import type { AIProvider } from '~/lib/llm/provider';
import { MAX_TOKENS } from './constants';
import { getSystemPrompt } from './prompts';

export type Messages = UIMessage[];

export type StreamingOptions = Omit<Parameters<typeof _streamText>[0], 'model' | 'messages' | 'prompt'>;

export async function streamText(
  messages: Messages,
  env: Env,
  options?: StreamingOptions,
  provider: AIProvider = 'ollama',
) {
  return _streamText({
    model: getLanguageModel(provider, env),
    instructions: getSystemPrompt(),
    maxOutputTokens: MAX_TOKENS,
    messages: await convertToModelMessages(messages),
    ...options,
  });
}
