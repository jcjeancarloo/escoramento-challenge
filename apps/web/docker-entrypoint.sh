#!/bin/sh
# Entrypoint script to fix .next folder permissions

echo "Entrypoint: Fixing permissions..."
echo "UID: $(id -u), GID: $(id -g)"

# Fix .next folder ownership if it exists (run as root)
if [ -d "/app/apps/web/.next" ]; then
    echo "Fixing .next permissions..."
    chown -R nextjs:nodejs /app/apps/web/.next 2>/dev/null || true
    ls -la /app/apps/web/.next
else
    echo ".next folder does not exist yet"
fi

# Fix node_modules ownership if it exists
if [ -d "/app/apps/web/node_modules" ]; then
    chown -R nextjs:nodejs /app/apps/web/node_modules 2>/dev/null || true
fi

echo "Entrypoint: Done, executing command as nextjs..."
# Execute the main command as nextjs user
exec su-exec nextjs:nodejs "$@"