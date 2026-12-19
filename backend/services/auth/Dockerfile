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

CMD [ "npm","start" ]
