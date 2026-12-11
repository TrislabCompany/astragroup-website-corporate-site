# The site as Cloudflare Pages serves it, for `docker compose up` (docs/local-ports.md).
# Local only: a deploy uploads dist/ to Pages and never uses this image.
FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
WORKDIR /site
ENV ASTRO_TELEMETRY_DISABLED=1 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 WRANGLER_SEND_METRICS=false
# Wrangler's server (workerd) needs the system's certificate authorities to start.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*

COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

COPY . .
RUN pnpm build \
  && PLATFORM_ENVIRONMENT=local node scripts/write-config.mjs dist \
  && mkdir -p .wrangler && chown node:node .wrangler

USER node
# Inside the container only; docker-compose.yml publishes the port on 127.0.0.1.
CMD ["node", "scripts/ports.mjs", "pages", "--ip", "0.0.0.0"]
