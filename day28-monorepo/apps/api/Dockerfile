# ==============================================================================
# STAGE 1: Builder (Installs all deps & compiles TypeScript -> dist/)
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy lockfile first to cache npm ci across code-only edits
COPY package*.json ./
RUN npm ci

# Copy source code and compile NestJS into /app/dist
COPY . .
RUN npm run build

# ==============================================================================
# STAGE 2: Production Runtime (Minimal Alpine + Runtime Deps + dist/ only)
# ==============================================================================
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Install ONLY runtime dependencies and clean npm cache
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy only compiled JavaScript from Stage 1 with non-root ownership
COPY --from=builder --chown=node:node /app/dist ./dist

# Run as unprivileged user instead of root
USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]