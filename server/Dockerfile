# ==========================================
# CodeAlpha PM Tool - Backend Production Dockerfile
# Multi-stage lightweight Node.js Alpine build
# ==========================================

# Stage 1: Dependencies installation
FROM node:20-alpine AS dependencies

WORKDIR /app

# Copy dependency definition files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev && npm cache clean --force

# Stage 2: Production runtime image
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Install wget for healthcheck (included in alpine)
RUN apk add --no-cache wget

# Create uploads directory and set permissions for non-root node user
RUN mkdir -p /app/uploads && chown -R node:node /app

# Copy production node_modules from dependencies stage
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules

# Copy application source code
COPY --chown=node:node . .

# Set non-root user
USER node

# Expose backend port
EXPOSE 5000

# Container healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

# Start production server
CMD ["node", "src/server.js"]
