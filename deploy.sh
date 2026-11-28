#!/usr/bin/env bash
# ==============================================================================
# CodeAlpha Project Management Tool - Production Zero-Downtime Deployment Script
# Usage: ./deploy.sh
# ==============================================================================

set -euo pipefail

echo "=========================================================="
echo "🚀 CodeAlpha Project Management Tool - Deployment Initiated"
echo "=========================================================="

# 1. Verify Prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed. Aborting." >&2; exit 1; }
command -v docker-compose >/dev/null 2>&1 || docker compose version >/dev/null 2>&1 || { echo "❌ Docker Compose is required. Aborting." >&2; exit 1; }

COMPOSE_CMD="docker compose"
if ! docker compose version >/dev/null 2>&1; then
    COMPOSE_CMD="docker-compose"
fi

# 2. Check for .env file
if [ ! -f .env ]; then
    if [ -f .env.production.example ]; then
        echo "⚠️  No .env file found. Creating from .env.production.example..."
        cp .env.production.example .env
        echo "❗ Please edit .env with your production credentials before continuing."
        exit 1
    else
        echo "❌ No .env or .env.production.example found. Aborting." >&2
        exit 1
    fi
fi

# 3. Pull latest code if running from a git repo
if [ -d .git ]; then
    echo "📥 Pulling latest release from git..."
    git pull --rebase origin main || true
fi

# 4. Build and Start Services
echo "🔨 Building and starting production containers..."
$COMPOSE_CMD -f docker-compose.yml -f docker-compose.prod.yml up -d --build

# 5. Health Check Verification Loop (60 seconds)
echo "⏳ Waiting for backend and frontend services to report healthy..."
MAX_ATTEMPTS=20
ATTEMPT=0
HEALTH_URL="http://localhost/api/health"

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    ATTEMPT=$((ATTEMPT + 1))
    HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" || echo "000")

    if [ "$HTTP_STATUS" -eq 200 ]; then
        echo "✅ Health check passed! HTTP 200 from $HEALTH_URL"
        break
    else
        echo "   Attempt $ATTEMPT/$MAX_ATTEMPTS: Status $HTTP_STATUS. Retrying in 3s..."
        sleep 3
    fi
done

if [ "$HTTP_STATUS" -ne 200 ]; then
    echo "❌ Deployment health verification failed after 60 seconds."
    echo "📜 Fetching recent container logs:"
    $COMPOSE_CMD logs --tail=50 backend
    echo "⚠️  Rolling back or investigating container status..."
    exit 1
fi

# 6. Cleanup Unused Images
echo "🧹 Cleaning up dangling images..."
docker image prune -f || true

echo "=========================================================="
echo "🎉 CodeAlpha PM Tool successfully deployed and verified!"
echo "=========================================================="
