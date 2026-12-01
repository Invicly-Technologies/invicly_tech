# Runtime image for Google Cloud Run. Build the app first on the host (`npm run build`, which produces
# .next/standalone thanks to `output: "standalone"`), then `docker build`. Keeping the Next.js build out of
# Docker reuses the host's build cache and keeps the image small (no node_modules, no sources).
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=8080
# --chown on COPY (not a later `chown -R`, which would duplicate the 300+ MB of pages in a second layer).
# The node user must own .next: Next writes regenerated (ISR) pages there.
COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./.next/static
COPY --chown=node:node public ./public
USER node
EXPOSE 8080
CMD ["node", "server.js"]
