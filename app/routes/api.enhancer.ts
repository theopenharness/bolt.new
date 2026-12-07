import type { ActionFunctionArgs } from 'react-router';
import { cloudflareContext } from '~/lib/cloudflare-context';
import { streamText } from '~/lib/.server/llm/stream-text';
import { resolveAIProvider } from '~/lib/llm/provider';
import { stripIndents } from '~/utils/stripIndent';

export async function action(args: ActionFunctionArgs) {
  return enhancerAction(args);
}

async function enhancerAction({ context, request }: ActionFunctionArgs) {
  const { message, provider: requestedProvider } = (await request.json()) as {
    message: string;
    provider?: unknown;
  };

  const provider = resolveAIProvider(requestedProvider);

  if (!provider) {
    return new Response('Unsupported AI provider.', { status: 400 });
  }

  try {
    const result = await streamText(
      [
        {
          role: 'user',
          parts: [
            {
              type: 'text',
              text: stripIndents`
          I want you to improve the user prompt that is wrapped in \`<original_prompt>\` tags.

          IMPORTANT: Only respond with the improved prompt and nothing else!

          <original_prompt>
            ${message}
          </original_prompt>
        `,
            },
          ],
          id: 'prompt-enhancer',
        },
      ],
      context.get(cloudflareContext).env,
      undefined,
      provider,
    );

    return new Response(result.textStream.pipeThrough(new TextEncoderStream()), {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  } catch (error) {
    console.log(error);

    throw new Response(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  }
}
