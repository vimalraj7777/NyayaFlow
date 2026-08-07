# ---- API (Express) ----
FROM node:22-alpine AS api-base
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --ignore-scripts

FROM api-base AS api-build
COPY server/ ./
RUN npm run build

FROM node:22-alpine AS api-run
ENV NODE_ENV=production
WORKDIR /app
COPY --from=api-build /app/dist ./dist
COPY --from=api-build /app/node_modules ./node_modules
COPY --from=api-build /app/package.json ./package.json
COPY --from=api-build /app/.env.example ./.env.example
EXPOSE 4000
USER node
CMD ["node", "dist/index.js"]
