FROM node:22-bookworm-slim AS deps
WORKDIR /app
# Dockerfile.dockerignore restricts this context to manifests, source and migrations.
COPY . .
RUN --mount=type=secret,id=ca,target=/etc/ssl/certs/ca-certificates.crt \
    export NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt && \
    npm install -g "$(node -p 'require("./package.json").packageManager')" && \
    pnpm --filter @mini/api... install --prod --ignore-scripts --frozen-lockfile && \
    chmod -R a+rX /app

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=8080
COPY --from=deps /app/ /app/
WORKDIR /app/apps/api
USER node
EXPOSE 8080
CMD ["node", "--import", "tsx", "src/main.ts"]
