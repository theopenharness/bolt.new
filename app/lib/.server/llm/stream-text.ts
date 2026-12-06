import { streamText as _streamText, convertToModelMessages, type UIMessage } from 'ai';
import { getOllamaModel } from '~/lib/.server/llm/model';
import { MAX_TOKENS } from './constants';
import { getSystemPrompt } from './prompts';

export type Messages = UIMessage[];

export type StreamingOptions = Omit<Parameters<typeof _streamText>[0], 'model' | 'messages' | 'prompt'>;

export async function streamText(messages: Messages, env: Env, options?: StreamingOptions) {
  return _streamText({
    model: getOllamaModel(env),
    instructions: getSystemPrompt(),
    maxOutputTokens: MAX_TOKENS,
    messages: await convertToModelMessages(messages),
    ...options,
  });
}
