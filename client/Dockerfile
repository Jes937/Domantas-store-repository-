FROM oven/bun:1
WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

COPY . .

ARG BUN_PUBLIC_API_URL

ENV NODE_ENV=production
ENV BUN_PUBLIC_API_URL=${BUN_PUBLIC_API_URL}
EXPOSE 3000

CMD ["bun", "src/index.ts"]