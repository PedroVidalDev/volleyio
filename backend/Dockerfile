# syntax=docker/dockerfile:1
#
# VolleyIO API: Express REST + Colyseus WebSocket on a single port (2567).
# Build from the repository root (the API depends on the `shared` workspace):
#   docker build -f backend/Dockerfile -t volleyio-api .
# No external database or cache: accounts live in a SQLite file on the /data volume.

# Debian slim (glibc) + OpenSSL, which Prisma's query engine needs.
FROM node:22-bookworm-slim AS system
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Workspace manifests and the Prisma schema (the backend's postinstall generates the client).
FROM system AS manifests
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY backend/prisma/schema.prisma backend/prisma/

# Compiles shared and backend with the dev toolchain (TypeScript).
FROM manifests AS build
RUN npm ci --workspace=shared --workspace=backend --include-workspace-root
COPY tsconfig.base.json ./
COPY shared/ shared/
COPY backend/ backend/
RUN npm run build --workspace=shared && npm run build --workspace=backend

# Production dependencies only (includes the Prisma CLI that applies migrations on start).
FROM manifests AS deps
RUN npm ci --omit=dev --workspace=shared --workspace=backend

FROM system AS runtime
ENV NODE_ENV=production \
    PORT=2567 \
    DATABASE_URL=file:/data/volleyio.db \
    PATH=/app/backend/node_modules/.bin:/app/node_modules/.bin:$PATH
COPY --from=deps /app ./
COPY --from=build /app/shared/dist shared/dist
COPY --from=build /app/backend/dist backend/dist
COPY backend/prisma/migrations backend/prisma/migrations
# The SQLite volume must be writable by the unprivileged user that runs the server.
RUN mkdir -p /data && chown node:node /data
USER node
WORKDIR /app/backend
VOLUME ["/data"]
EXPOSE 2567
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://localhost:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Applies pending migrations (creates the database on the first start), then runs the server.
CMD ["sh", "-c", "prisma migrate deploy && exec node dist/index.js"]
