# Configuration

## Environment variables

The repository includes `.env.example` as a starting point for local configuration. Copy it to `.env` and fill in values required by the providers you use. The `.env` file is ignored by Git.

`OLLAMA_ENABLED` controls the local Ollama provider. Set it to `false` to remove Ollama from the provider selector and reject requests that select it. Ollama is enabled by default. OpenRouter remains available when configured.

Check `.env.example` and `app/lib/llm/environment.ts` for the current variable names and defaults.

## Cloudflare Worker

`wrangler.toml` defines the Worker name, entry point, compatibility date, and compatibility flags. The application worker entry point is `workers/app.ts`.

The `deploy` package script builds the application before running `wrangler deploy`. Review the Cloudflare account and environment settings before deploying.
