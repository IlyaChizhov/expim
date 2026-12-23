FROM node:22-slim AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/

FROM manifests AS build
# better-sqlite3 уже содержит готовые сборки. Без флага npm попробует собрать её сам и потребует Python.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM manifests AS deps
RUN npm ci --omit=dev --workspace server --ignore-scripts

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DB_PATH=/data/expim.sqlite
RUN mkdir -p /data
COPY --from=deps /app/node_modules ./node_modules
COPY server/package.json server/
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist
EXPOSE 3000
CMD ["node", "server/dist/main.js"]
