import type { ActionFunctionArgs } from 'react-router';
import { cloudflareContext } from '~/lib/cloudflare-context';
import { MAX_RESPONSE_SEGMENTS, MAX_TOKENS } from '~/lib/.server/llm/constants';
import { CONTINUE_PROMPT } from '~/lib/.server/llm/prompts';
import { streamText, type Messages, type StreamingOptions } from '~/lib/.server/llm/stream-text';
import SwitchableStream from '~/lib/.server/llm/switchable-stream';
import { isOllamaEnabled } from '~/lib/llm/environment';
import { resolveAIProvider } from '~/lib/llm/provider';

export async function action(args: ActionFunctionArgs) {
  return chatAction(args);
}

async function chatAction({ context, request }: ActionFunctionArgs) {
  const { messages, provider: requestedProvider } = (await request.json()) as {
    messages: Messages;
    provider?: unknown;
  };

  const env = context.get(cloudflareContext).env;
  const processEnv = typeof process === 'undefined' ? {} : process.env;
  const provider = resolveAIProvider(requestedProvider, isOllamaEnabled(processEnv, env));

  if (!provider) {
    return new Response('Unsupported AI provider.', { status: 400 });
  }

  const stream = new SwitchableStream();

  try {
    const options: StreamingOptions = {
      toolChoice: 'none',
      onEnd: async ({ text: content, finishReason }) => {
        if (finishReason !== 'length') {
          return stream.close();
        }

        if (stream.switches >= MAX_RESPONSE_SEGMENTS) {
          throw Error('Cannot continue message: Maximum segments reached');
        }

        const switchesLeft = MAX_RESPONSE_SEGMENTS - stream.switches;

        console.log(`Reached max token limit (${MAX_TOKENS}): Continuing message (${switchesLeft} switches left)`);

        messages.push({ id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'text', text: content }] });
        messages.push({ id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text: CONTINUE_PROMPT }] });

        const result = await streamText(messages, env, options, provider);

        return stream.switchSource(result.textStream.pipeThrough(new TextEncoderStream()));
      },
    };

    const result = await streamText(messages, env, options, provider);

    stream.switchSource(result.textStream.pipeThrough(new TextEncoderStream()));

    return new Response(stream.readable, {
      status: 200,
      headers: {
        contentType: 'text/plain; charset=utf-8',
      },
    });
  } catch (error) {
    console.log(error);

    throw new Response(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  }
}
