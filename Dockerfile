# Production image. Railway builds this on every push to main; `docker build .` works the same locally.

FROM node:24-slim AS build
WORKDIR /app
ENV CI=true
RUN npm install -g pnpm@12.21.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build
# Keep only what the pre-deploy migration needs at runtime (drizzle-orm, postgres).
RUN pnpm install --prod --frozen-lockfile --offline

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.output ./.output
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/drizzle ./drizzle
EXPOSE 3000
# Pre-deploy (set on Railway): node scripts/migrate.mjs
CMD ["node", ".output/server/index.mjs"]
