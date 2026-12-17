# Build stage
FROM node:22-alpine AS builder
WORKDIR /app
COPY . .
RUN corepack enable pnpm && pnpm install
RUN pnpm --filter=@escoramento/api build
RUN pnpm deploy --filter=@escoramento/api --prod /app/deploy
RUN cp -r /app/apps/api/dist /app/deploy/dist

# Runtime stage
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Install curl for healthcheck
RUN apk add --no-cache curl

COPY --from=builder --chown=nodejs:nodejs /app/deploy/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/deploy/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/deploy/package.json ./

USER nodejs

EXPOSE 3001
CMD ["node", "dist/main.js"]