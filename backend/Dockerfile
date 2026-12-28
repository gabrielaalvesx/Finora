FROM node:24-alpine AS ui
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --ignore-scripts
COPY frontend/ .
COPY docs/openapi.json ../docs/openapi.json
RUN npm run build

FROM golang:1.25-alpine AS builder
WORKDIR /app
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ .
COPY --from=ui /app/backend/cmd/server/web/ cmd/server/web/
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /finora ./cmd/server

FROM alpine:3
RUN adduser -D finora
USER finora
ENV HOME=/home/finora LISTEN=0.0.0.0:8787
COPY --from=builder /finora /usr/local/bin/finora
EXPOSE 8787
CMD ["finora"]
