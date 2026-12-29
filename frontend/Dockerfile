# Stage 1: Compile the React and TypeScript application.
FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --no-audit --no-fund

COPY index.html tsconfig.json vite.config.ts ./
COPY src/ ./src/

RUN npm run build


# Stage 2: Serve the production assets with Nginx.
FROM nginx:stable-alpine AS runtime

RUN rm -f /etc/nginx/conf.d/default.conf \
    && rm -rf /usr/share/nginx/html/*

COPY nginx.conf /etc/nginx/nginx.conf

COPY --from=build /app/dist/ /usr/share/nginx/html/

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS --max-time 3 http://127.0.0.1:8080/nginx-health || exit 1

ENTRYPOINT ["nginx"]

CMD ["-g", "daemon off;"]
