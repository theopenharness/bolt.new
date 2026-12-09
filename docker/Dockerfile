FROM node:22-bookworm-slim AS build

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.4.0 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

FROM node:22-bookworm-slim AS launch

WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/wrangler.toml ./wrangler.toml
COPY --from=build /app/build/server ./build/server
COPY --from=build /app/build/client ./build/client

EXPOSE 3000

CMD ["./node_modules/.bin/wrangler", "dev", "--config", "build/server/wrangler.json", "--ip", "0.0.0.0", "--port", "3000"]
