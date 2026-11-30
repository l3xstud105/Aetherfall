FROM node:22-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build
RUN npm run server:build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=7777
# Realm database lives on a mounted volume so player data survives redeploys/restarts.
# Mount a persistent volume at /data (e.g. docker run -v aetherfall-data:/data ...).
ENV DB_PATH=/data/aetherfall_realm.db

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server/server.mjs ./server/server.mjs

# Create the data dir (volume mount point) and run as the non-root node user.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
VOLUME ["/data"]

EXPOSE 7777

CMD ["node", "server/server.mjs"]
