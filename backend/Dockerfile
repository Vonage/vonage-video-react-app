FROM node:22.23-bookworm-slim AS build

ARG BUILD_SCOPE=all
ARG API_URL=

WORKDIR /app

RUN npm install --global --ignore-scripts pnpm@12.11.2

COPY . .

RUN pnpm install --frozen-lockfile --prod=false --ignore-scripts
RUN pnpm build "$BUILD_SCOPE"

FROM node:22.23-bookworm-slim

ENV NODE_ENV=production

WORKDIR /app

COPY --from=build /app/env.sh /app/env.defaults.sh ./
COPY --from=build --chown=node:node /app/backend/dist ./dist

USER node

EXPOSE 3345

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://localhost:3345/_/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["bash", "-c", "source ./env.sh && exec node ./dist/bundle.cjs"]
