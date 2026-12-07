# ADR-008: Docker Development Environment

- **Status:** Proposed
- **Date:** 2026-12-07

## Services
```yaml
services:
  mongodb:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]
    healthcheck: mongosh --eval "db.adminCommand('ping')"

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    ports: ["9000:9000", "9001:9001"]
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    volumes: [minio_data:/data]
    healthcheck: curl -f http://localhost:9000/minio/health/live

  api:
    build: ./apps/api
    ports: ["3001:3001"]
    environment: (from .env)
    depends_on: [mongodb, minio]
    healthcheck: curl -f http://localhost:3001/health

  web:
    build: ./apps/web
    ports: ["3000:3000"]
    environment: (from .env)
    depends_on: [api]
    healthcheck: curl -f http://localhost:3000

volumes:
  mongo_data:
  minio_data:
```

## Key Points
- **No local Node.js/MongoDB/MinIO install required** — only Docker + docker-compose
- **MinIO over LocalStack:** Lighter, faster, pure S3 API, no AWS emulation overhead
- **Healthchecks** for proper startup ordering
- **Volumes** for data persistence across restarts
- **`.env.example`** documents all required variables
- **Commands in containers:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

## Dockerfiles
- **Multi-stage:** builder → runner (smaller production images)
- **Non-root user** in runner
- **pnpm** for fast, deterministic installs

## Environment Variables (`.env.example`)
```env
# MongoDB
MONGODB_URI=mongodb://mongodb:27017/escoramento
MONGODB_TEST_URI=mongodb://mongodb:27017/escoramento_test

# S3 / MinIO
S3_ENDPOINT=http://minio:9000
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=minioadmin
S3_SECRET_ACCESS_KEY=minioadmin
S3_BUCKET=escoramento-files
S3_FORCE_PATH_STYLE=true

# API
API_PORT=3001
API_HOST=0.0.0.0
JWT_SECRET=dev-secret-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Admin (simulated)
ADMIN_EMAIL=admin@escoramento.local
ADMIN_PASSWORD_HASH=$2b$12$...  # bcrypt hash of "changeme"

# Web
NEXT_PUBLIC_API_URL=http://api:3001
WEB_PORT=3000
```

## Validation
- `docker compose up --build` starts all services healthy
- `docker compose exec api pnpm test` runs tests in container
- `docker compose exec web pnpm test` runs tests in container
- Data persists across `docker compose down/up`