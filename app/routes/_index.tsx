import { ClientOnly } from 'remix-utils/client-only';
import { BaseChat } from '~/components/chat/BaseChat';
import { Chat } from '~/components/chat/Chat.client';
import { Header } from '~/components/header/Header';
import { cloudflareContext } from '~/lib/cloudflare-context';
import { isOllamaEnabled } from '~/lib/llm/environment';
import { useLoaderData, type LoaderFunctionArgs } from 'react-router';

export const meta = () => {
  return [{ title: 'Bolt' }, { name: 'description', content: 'Talk with Bolt, an AI assistant from StackBlitz' }];
};

export const loader = ({ context }: LoaderFunctionArgs) => {
  const processEnv = typeof process === 'undefined' ? {} : process.env;
  const cloudflareEnv = context.get(cloudflareContext).env;

  return { ollamaEnabled: isOllamaEnabled(processEnv, cloudflareEnv) };
};

export default function Index() {
  const { ollamaEnabled } = useLoaderData<typeof loader>();

  return (
    <div className="flex flex-col h-full w-full">
      <Header />
      <ClientOnly fallback={<BaseChat ollamaEnabled={ollamaEnabled} />}>
        {() => <Chat ollamaEnabled={ollamaEnabled} />}
      </ClientOnly>
    </div>
  );
}
