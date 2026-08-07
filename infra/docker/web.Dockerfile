# ---- Web (Next.js 15) ----
FROM node:22-alpine AS web-base
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci --ignore-scripts

FROM web-base AS web-build
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/ ./
RUN npm run build

FROM node:22-alpine AS web-run
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=web-build /app/.next ./.next
COPY --from=web-build /app/node_modules ./node_modules
COPY --from=web-build /app/package.json ./package.json
COPY --from=web-build /app/public ./public
COPY --from=web-build /app/next.config.ts ./next.config.ts
EXPOSE 3000
USER node
CMD ["npm", "run", "start"]
