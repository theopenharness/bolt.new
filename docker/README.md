# Docker

From the repository root, copy `.env.example` to `.env`, add the provider settings you want to use, then build and launch the app:

```sh
cp .env.example .env
docker compose -f docker/compose.yaml up --build
```

Open <http://localhost:3000>. The image uses a build stage to compile the Cloudflare Worker and a launch stage to serve that build locally with Wrangler. Compose passes the root `.env` values to the container; `.env` is excluded from the Docker build context.
