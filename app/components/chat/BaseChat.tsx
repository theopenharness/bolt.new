import type { UIMessage } from 'ai';
import React, { type RefCallback } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { Menu } from '~/components/sidebar/Menu.client';
import { IconButton } from '~/components/ui/IconButton';
import { Workbench } from '~/components/workbench/Workbench.client';
import { classNames } from '~/utils/classNames';
import { Messages } from './Messages.client';
import { SendButton } from './SendButton.client';
import { isAIProvider, type AIProvider } from '~/lib/llm/provider';

import styles from './BaseChat.module.scss';

interface BaseChatProps {
  textareaRef?: React.RefObject<HTMLTextAreaElement | null> | undefined;
  messageRef?: RefCallback<HTMLDivElement> | undefined;
  scrollRef?: RefCallback<HTMLDivElement> | undefined;
  showChat?: boolean;
  chatStarted?: boolean;
  isStreaming?: boolean;
  messages?: UIMessage[];
  enhancingPrompt?: boolean;
  promptEnhanced?: boolean;
  input?: string;
  handleStop?: () => void;
  sendMessage?: (event: React.UIEvent, messageInput?: string) => void;
  handleInputChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  enhancePrompt?: () => void;
  provider?: AIProvider;
  ollamaEnabled?: boolean;
  onProviderChange?: (provider: AIProvider) => void;
}

const EXAMPLE_PROMPTS: { text: string; prompt?: string }[] = [
  {
    text: 'Build a todo app in React using Tailwind',
    prompt: `Build a complete, polished, and fully functional todo app in React using Vite and Tailwind CSS.

**Tech Stack**
- React and Vite project
- Tailwind CSS for all styling and responsive layout
- Lucide icons for UI actions
- Clean component-based structure with reusable components for the sidebar, task list, task editor, filters, and statistics

**Core Features**
- Create, edit, complete/uncomplete, and delete tasks
- Each task should support: title, optional description/notes, a category/project, a priority (Low, Medium, High), a due date, and a completion status
- Inline quick-add input and a dedicated form/modal for adding and editing full task details
- Filter tasks by status (All, Active, Completed), category, and priority
- Search tasks by title and description
- Sort tasks by due date, priority, or creation date
- Show overdue tasks clearly with visual indicators, and show "due today" highlights
- Categories/projects list in a sidebar with counts, plus the ability to add a new category
- Dashboard statistics: total tasks, completed tasks, active tasks, overdue tasks, and overall completion percentage with a progress bar
- Bulk actions such as clearing completed tasks
- Empty states for no tasks, no search results, and no completed tasks

**Persistence and Data**
- Persist all tasks and categories in \`localStorage\` so data survives page reloads
- Seed the app with a small set of realistic sample tasks on first load if no saved data exists
- Load saved data safely with fallback defaults if stored data is missing or invalid

**UX and Design**
- Modern, clean, professional productivity-app design — no generic placeholder styling, no emojis in the UI
- Fully responsive layout that works well on mobile and desktop
- Support a dark mode toggle that persists in \`localStorage\`
- Smooth micro-interactions for adding, completing, and deleting tasks, plus subtle transitions when filtering
- Keyboard support: Enter to submit the add/edit form, Escape to cancel editing
- Accessible controls with clear labels, focus states, and sufficient color contrast
- Priority and status should be recognizable by both color and text/icon, not color alone

**Deliverable**
- Deliver a runnable Vite project with the full source code, correctly configured Tailwind setup, and the dev server running without errors
- Do not leave placeholder text, TODO comments, or non-functional buttons`,
  },
  {
    text: 'Build a simple blog using Astro',
    prompt: `Build a simple, polished, production-ready blog using Astro with TypeScript. Create a complete static site with no backend or database.

Requirements:

- Set up a modern Astro project with a clean, maintainable file structure using layouts, reusable components, and Content Collections.
- Define a typed \`blog\` content collection for Markdown/MDX posts in \`src/content/blog\`, with fields for title, description, publication date, updated date, tags, and draft status.
- Create at least six realistic sample blog posts with properly formatted Markdown, headings, lists, links, blockquotes, images or visual placeholders, and fenced code blocks with syntax highlighting.
- Build these pages and routes:
  - Home page with a hero section, featured post, and recent posts
  - Blog index with all posts, search, and filtering by tag
  - Individual blog post pages generated with \`getStaticPaths\`
  - About page
  - Tags index and individual tag pages
  - Custom 404 page
- Add a consistent layout with responsive header, navigation, mobile menu, footer, and automatic active-link styling.
- Use a clean editorial design with strong typography, comfortable reading width, subtle spacing and borders, and both light and dark modes. Persist the theme choice and respect the user's system preference initially.
- On individual posts, show publication date, updated date when present, reading time, and tags; exclude drafts from production listings; sort posts newest-first.
- Add SEO support including page titles, descriptions, canonical URLs, Open Graph/Twitter metadata, and a reusable SEO/head component.
- Generate an RSS feed and sitemap using official Astro integrations.
- Make the site fully responsive and accessible with semantic HTML, keyboard-visible focus states, sufficient contrast, descriptive alt text, and support for reduced-motion preferences.
- Keep the implementation simple and dependency-light. Prefer Astro, TypeScript, and Tailwind CSS if already available, otherwise use clean scoped CSS with variables.
- Ensure \`npm install\`, \`npm run dev\`, and \`npm run build\` all work successfully, and verify the production build passes without errors.`,
  },
  { text: 'Create a cookie consent form using Material UI' },
  { text: 'Make a space invaders game' },
  { text: 'How do I center a div?' },
];

const TEXTAREA_MIN_HEIGHT = 76;

export const BaseChat = React.forwardRef<HTMLDivElement, BaseChatProps>(
  (
    {
      textareaRef,
      messageRef,
      scrollRef,
      showChat = true,
      chatStarted = false,
      isStreaming = false,
      enhancingPrompt = false,
      promptEnhanced = false,
      messages,
      input = '',
      ollamaEnabled = true,
      sendMessage,
      handleInputChange,
      enhancePrompt,
      handleStop,
      provider = ollamaEnabled ? 'ollama' : 'openrouter',
      onProviderChange = () => undefined,
    },
    ref,
  ) => {
    const TEXTAREA_MAX_HEIGHT = chatStarted ? 400 : 200;

    return (
      <div
        ref={ref}
        className={classNames(
          styles.BaseChat,
          'relative flex h-full w-full overflow-hidden bg-bolt-elements-background-depth-1',
        )}
        data-chat-visible={showChat}
      >
        <ClientOnly>{() => <Menu />}</ClientOnly>
        <div ref={scrollRef} className="flex overflow-y-auto w-full h-full">
          <div className={classNames(styles.Chat, 'flex flex-col flex-grow min-w-[var(--chat-min-width)] h-full')}>
            {!chatStarted && (
              <div id="intro" className="mt-[26vh] max-w-chat mx-auto">
                <h1 className="text-5xl text-center font-bold text-bolt-elements-textPrimary mb-2">
                  Where ideas begin
                </h1>
                <p className="mb-4 text-center text-bolt-elements-textSecondary">
                  Bring ideas to life in seconds or get help on existing projects.
                </p>
              </div>
            )}
            <div
              className={classNames('pt-6 px-6', {
                'h-full flex flex-col': chatStarted,
              })}
            >
              <ClientOnly>
                {() => {
                  return chatStarted ? (
                    <Messages
                      ref={messageRef}
                      className="flex flex-col w-full flex-1 max-w-chat px-4 pb-6 mx-auto z-1"
                      messages={messages}
                      isStreaming={isStreaming}
                    />
                  ) : null;
                }}
              </ClientOnly>
              <div
                className={classNames('relative w-full max-w-chat mx-auto z-prompt', {
                  'sticky bottom-0': chatStarted,
                })}
              >
                <div
                  data-chat-prompt-box
                  className={classNames(
                    'shadow-sm border border-bolt-elements-borderColor bg-bolt-elements-prompt-background backdrop-filter backdrop-blur-[8px] rounded-lg overflow-hidden',
                  )}
                >
                  <textarea
                    ref={textareaRef}
                    className={`w-full pl-4 pt-4 pr-16 focus:outline-none resize-none text-md text-bolt-elements-textPrimary placeholder-bolt-elements-textTertiary bg-transparent`}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        if (event.shiftKey) {
                          return;
                        }

                        event.preventDefault();

                        sendMessage?.(event);
                      }
                    }}
                    value={input}
                    onChange={(event) => {
                      handleInputChange?.(event);
                    }}
                    style={{
                      minHeight: TEXTAREA_MIN_HEIGHT,
                      maxHeight: TEXTAREA_MAX_HEIGHT,
                    }}
                    placeholder="How can Bolt help you today?"
                    translate="no"
                  />
                  <ClientOnly>
                    {() => (
                      <SendButton
                        show={input.length > 0 || isStreaming}
                        isStreaming={isStreaming}
                        onClick={(event) => {
                          if (isStreaming) {
                            handleStop?.();
                            return;
                          }

                          sendMessage?.(event);
                        }}
                      />
                    )}
                  </ClientOnly>
                  <div className="flex justify-between text-sm p-4 pt-2">
                    <div className="flex gap-1 items-center">
                      <label className="sr-only" htmlFor="ai-provider">
                        AI provider
                      </label>
                      <select
                        id="ai-provider"
                        aria-label="AI provider"
                        value={provider}
                        onChange={(event) => {
                          if (isAIProvider(event.target.value)) {
                            onProviderChange(event.target.value);
                          }
                        }}
                        className="max-w-36 cursor-pointer rounded-md border border-bolt-elements-borderColor bg-bolt-elements-background-depth-1 px-2 py-1 text-xs text-bolt-elements-textSecondary focus:outline-none focus:ring-1 focus:ring-bolt-elements-borderColorActive"
                      >
                        {ollamaEnabled && <option value="ollama">Ollama (local)</option>}
                        <option value="openrouter">OpenRouter</option>
                      </select>
                      <IconButton
                        title="Enhance prompt"
                        disabled={input.length === 0 || enhancingPrompt}
                        className={classNames({
                          'opacity-100!': enhancingPrompt,
                          'text-bolt-elements-item-contentAccent! pr-1.5 enabled:hover:bg-bolt-elements-item-backgroundAccent!':
                            promptEnhanced,
                        })}
                        onClick={() => enhancePrompt?.()}
                      >
                        {enhancingPrompt ? (
                          <>
                            <div className="i-svg-spinners:90-ring-with-bg text-bolt-elements-loader-progress text-xl"></div>
                            <div className="ml-1.5">Enhancing prompt...</div>
                          </>
                        ) : (
                          <>
                            <div className="i-bolt:stars text-xl"></div>
                            {promptEnhanced && <div className="ml-1.5">Prompt enhanced</div>}
                          </>
                        )}
                      </IconButton>
                    </div>
                    {input.length > 3 ? (
                      <div className="text-xs text-bolt-elements-textTertiary">
                        Use <kbd className="kdb">Shift</kbd> + <kbd className="kdb">Return</kbd> for a new line
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="bg-bolt-elements-background-depth-1 pb-6">{/* Ghost Element */}</div>
              </div>
            </div>
            {!chatStarted && (
              <div id="examples" className="relative w-full max-w-xl mx-auto mt-8 flex justify-center">
                <div className="flex flex-col space-y-2 [mask-image:linear-gradient(to_bottom,black_0%,transparent_180%)] hover:[mask-image:none]">
                  {EXAMPLE_PROMPTS.map((examplePrompt, index) => {
                    return (
                      <button
                        key={index}
                        onClick={(event) => {
                          sendMessage?.(event, examplePrompt.prompt ?? examplePrompt.text);
                        }}
                        className="group flex items-center w-full gap-2 justify-center bg-transparent text-bolt-elements-textTertiary hover:text-bolt-elements-textPrimary transition-theme"
                      >
                        {examplePrompt.text}
                        <div className="i-ph:arrow-bend-down-left" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <ClientOnly>{() => <Workbench chatStarted={chatStarted} isStreaming={isStreaming} />}</ClientOnly>
        </div>
      </div>
    );
  },
);
