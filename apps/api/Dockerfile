# CMP Ministries API — production image. Build from the repo root:
#   docker build -f apps/api/Dockerfile -t cmp-api .
FROM node:22-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile --filter api... \
 && pnpm --filter api build \
 && pnpm --filter api deploy --prod --legacy /out \
 && cp -r apps/api/dist /out/dist

FROM node:22-slim
ENV NODE_ENV=production PORT=4000
# pg_dump/pg_restore for ops/backup.sh and the restore check
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out /app
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# RUN_MIGRATIONS=1 applies pending migrations before the server starts.
CMD ["node", "dist/server.js"]
