FROM node:22-bookworm-slim

WORKDIR /app


COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/auth/package*.json ./services/auth/
RUN cd services/auth && npm ci --omit=dev

COPY services/auth ./services/auth
COPY shared ./shared

WORKDIR /app/services/auth
ENV NODE_ENV=production
USER node

EXPOSE 8001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:8001/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD [ "npm","start" ]
