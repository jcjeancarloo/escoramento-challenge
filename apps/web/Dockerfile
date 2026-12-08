# Build stage
FROM node:22-alpine AS builder
WORKDIR /app
COPY . .
RUN corepack enable pnpm && pnpm install
RUN pnpm --filter=@escoramento/web build
RUN pnpm deploy --filter=@escoramento/web --prod /app/deploy

# Runtime stage
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

COPY --from=builder --chown=nodejs:nodejs /app/deploy/.next/standalone/apps/web/ ./
COPY --from=builder --chown=nodejs:nodejs /app/deploy/.next/static ./.next/static
COPY --from=builder --chown=nodejs:nodejs /app/deploy/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/deploy/package.json ./

USER nodejs

EXPOSE 3000
CMD ["node", "server.js"]