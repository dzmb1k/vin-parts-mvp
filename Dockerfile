FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json schema.graphql ./
COPY shared ./shared
COPY gateway ./gateway
COPY vin-service ./vin-service
COPY catalog-service ./catalog-service
RUN pnpm build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY --from=build /app/dist ./dist
COPY schema.graphql ./schema.graphql
COPY public ./public
COPY catalog-service/data ./catalog-service/data
EXPOSE 3000 3001 3002
CMD ["pnpm", "run", "start:gateway"]


