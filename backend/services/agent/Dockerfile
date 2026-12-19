FROM node:22-bookworm-slim

WORKDIR /app


COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/agent/package*.json ./services/agent/
RUN cd services/agent && npm ci --omit=dev

COPY --chown=node:node services/agent ./services/agent
COPY --chown=node:node shared ./shared
RUN mkdir -p /app/services/agent/temp/uploads && \
    chown -R node:node /app/services/agent/temp

WORKDIR /app/services/agent
ENV NODE_ENV=production
USER node

EXPOSE 8003

CMD [ "npm","start" ]
