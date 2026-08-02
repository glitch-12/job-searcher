# Build context is the repo root: docker build -f backend/Dockerfile .
FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS deps
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend-web/package.json frontend-web/package.json
COPY shared/package.json shared/package.json
RUN npm ci

FROM deps AS build
COPY shared shared
COPY backend backend
RUN npm run build --workspace shared
RUN npx prisma generate --schema backend/prisma/schema.prisma
RUN npm run build --workspace backend

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/shared/dist ./shared/dist
COPY --from=build /app/shared/package.json ./shared/package.json
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/prisma ./backend/prisma
COPY --from=build /app/backend/openapi.yaml ./backend/openapi.yaml
COPY --from=build /app/backend/package.json ./backend/package.json

WORKDIR /app/backend
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy --schema prisma/schema.prisma && node dist/server.js"]
