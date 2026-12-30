# CMP Ministries website — production image. Build from the repo root:
#   docker build -f apps/web/Dockerfile -t cmp-web .
FROM node:22-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
# Public pages are prerendered, so the build needs these to use real content.
# Without API_URL the site is built with the sample content.
ARG API_URL
ARG INTERNAL_API_KEY
ARG SITE_URL
# Search console ownership tags (docs/seo.md); SITE_NOINDEX=1 keeps a staging server out of search.
ARG GOOGLE_SITE_VERIFICATION
ARG BING_SITE_VERIFICATION
ARG SITE_NOINDEX
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm install --frozen-lockfile --filter web... \
 && pnpm --filter web build

FROM node:22-slim
ENV NODE_ENV=production PORT=3000 NEXT_TELEMETRY_DISABLED=1
# The whole workspace: pnpm links apps/web/node_modules into the root store.
COPY --from=build --chown=node:node /repo /repo
WORKDIR /repo/apps/web
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
