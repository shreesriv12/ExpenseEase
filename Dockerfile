FROM node:20-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm ci --ignore-scripts
COPY . .
RUN npm rebuild bcrypt -w server && npm run build && npm run prisma:generate -w server

FROM node:20-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
RUN groupadd --gid 1001 expenseease && useradd --uid 1001 --gid expenseease --shell /bin/bash --create-home expenseease
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server ./server
COPY --from=build /app/client/dist ./server/public
WORKDIR /app/server
RUN mkdir -p uploads/receipts && chown -R expenseease:expenseease /app
USER expenseease
EXPOSE 3001
CMD ["node", "src/index.js"]
