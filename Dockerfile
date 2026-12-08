FROM node:22-alpine
WORKDIR /app
COPY package.json index.mjs mcp-stdio.mjs ./
ENTRYPOINT ["node", "index.mjs"]
