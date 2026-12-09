# Development setup

## Requirements

- Node.js 22 or newer
- pnpm 9.4.0

Install dependencies from the repository root:

```sh
pnpm install
```

Copy `.env.example` to `.env` and set the values needed for your provider configuration. Keep secrets in `.env`; do not commit that file.

## Run the application

Start the local development server:

```sh
pnpm run dev
```

The application uses React Router and the Cloudflare Vite plugin. The `start` script runs the built worker with Wrangler.

## Project commands

- `pnpm run build` builds the application.
- `pnpm run typecheck` generates worker and route types, then runs TypeScript.
- `pnpm run lint` runs Oxlint.
- `pnpm run test` runs the Vitest suite once.
- `pnpm run preview` builds the application and starts Vite preview.
- `pnpm run deploy` builds the application and deploys it with Wrangler.

See [CONTRIBUTING.md](../CONTRIBUTING.md) for contribution guidance.
