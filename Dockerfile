FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm ci && npm cache clean --force
COPY . .
# Prisma Client generation needs a URL-shaped value but does not connect.
# These placeholders exist only for this build step.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build DATABASE_URL_DIRECT=postgresql://build:build@localhost:5432/build npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl curl
COPY package*.json ./
RUN npm ci --omit=optional --omit=dev && npm cache clean --force
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/server ./server
COPY --from=builder --chown=node:node /app/shared ./shared
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/server.ts ./server.ts
COPY --from=builder --chown=node:node /app/package.json ./package.json
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build DATABASE_URL_DIRECT=postgresql://build:build@localhost:5432/build npx prisma generate

ARG PORT=3000
EXPOSE ${PORT}
ENV NODE_ENV=production

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:${PORT:-3000}/api/health || exit 1

RUN chown -R node:node /app
USER node

CMD ["npm", "run", "start"]
