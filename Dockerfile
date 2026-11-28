# ==========================================
# CodeAlpha PM Tool - Backend Production Dockerfile (Root context)
# ==========================================

FROM node:20-alpine AS dependencies

WORKDIR /app

COPY server/package*.json ./

RUN npm ci --omit=dev && npm cache clean --force

FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

RUN apk add --no-cache wget
RUN mkdir -p /app/uploads && chown -R node:node /app

COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node server/ .

USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "src/server.js"]
