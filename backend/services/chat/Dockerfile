FROM node:22-bookworm-slim

WORKDIR /app


COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/chat/package*.json ./services/chat/
RUN cd services/chat && npm ci --omit=dev

COPY services/chat ./services/chat
COPY shared ./shared

WORKDIR /app/services/chat
ENV NODE_ENV=production
USER node

EXPOSE 8002
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:8002/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD [ "npm","start" ]
