# Architecture

Bolt is a React application served through React Router and a Cloudflare Worker. The worker entry point is `workers/app.ts`. `wrangler.toml` sets the worker name, compatibility date, and Node.js compatibility flag.

## Application areas

- `app/routes` defines the chat and API routes. `app/routes.ts` configures route discovery.
- `app/components` contains the chat interface, editor, terminal, preview, and shared controls.
- `app/lib/llm` contains model provider selection and environment configuration.
- `app/lib/runtime` parses model messages and runs file and shell actions.
- `app/lib/persistence` stores chat history in the browser's IndexedDB database.
- `app/lib/stores` holds client state for chats, files, the editor, terminal, previews, settings, and workbench.
- `functions` contains Cloudflare Pages functions.

## Chat and project execution

The chat interface sends requests to server routes such as `api.chat`. The model response can contain actions for project files or shell commands. Runtime code parses those actions and applies them in the browser environment.

Bolt uses WebContainers to provide a Node.js environment in the browser. The workbench connects the file tree, code editor, terminal, and application preview to the active project.

Chat history and related browser state use the persistence modules. Server configuration and provider selection are handled separately in `app/lib/llm`.
