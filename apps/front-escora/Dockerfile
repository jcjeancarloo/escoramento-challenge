# Build stage
FROM node:24-alpine AS builder
WORKDIR /app
COPY . .
RUN corepack enable pnpm && pnpm install
RUN pnpm --filter=@escoramento/front-escora build

# Runtime stage
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Install curl for healthcheck
RUN apk add --no-cache curl

COPY --from=builder --chown=nodejs:nodejs /app/apps/front-escora/.next/standalone/apps/front-escora ./
COPY --from=builder --chown=nodejs:nodejs /app/apps/front-escora/.next/static ./.next/static
COPY --from=builder --chown=nodejs:nodejs /app/apps/front-escora/public ./public

USER nodejs

EXPOSE 3000
CMD ["node", "server.js"]