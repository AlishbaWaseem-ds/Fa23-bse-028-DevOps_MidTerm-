FROM docker.io/library/node:20-bookworm-slim

WORKDIR /app
# /app is read-only for the node user, so the JSON test report goes to /tmp
ENV PORT=3000 DATA_DIR=/data REPORT_FILE=/tmp/test-report.json

# No "npm install": the portal has no third-party packages
COPY package.json server.js ./
COPY lib ./lib
COPY public ./public
COPY scripts ./scripts
COPY tests ./tests

# The named volume copies this ownership the first time it is used
RUN mkdir -p /data && chown node:node /data

USER node
EXPOSE 3000
CMD ["node", "server.js"]
