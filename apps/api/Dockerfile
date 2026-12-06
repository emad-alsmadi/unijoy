FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Install production dependencies only (the API is plain CommonJS; no build step needed)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --legacy-peer-deps

# Copy the source. Secrets (.env), tests and logs are excluded via .dockerignore;
# configuration must come from runtime environment variables.
COPY . .

# Run as a non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
  && mkdir -p /app/logs /app/data/invoices \
  && chown -R appuser:appgroup /app
USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

CMD ["node", "app.cjs"]
