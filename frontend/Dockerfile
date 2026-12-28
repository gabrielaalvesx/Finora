FROM node:24-alpine AS ui
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --ignore-scripts
COPY frontend/ .
COPY docs/openapi.json ../docs/openapi.json
RUN npm run build
FROM nginx:alpine
COPY --from=ui /app/backend/cmd/server/web/ /usr/share/nginx/html/
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
