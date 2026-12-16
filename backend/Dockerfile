# ---- Build stage ----
FROM golang:1.25-alpine AS build
WORKDIR /src

# Download modules first so this layer is cached between code changes
COPY go.mod go.sum ./
RUN go mod download

COPY . .
# Static binaries: the API plus the two one-off seed commands
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api \
 && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/seeder ./cmd/seeder \
 && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/seed_tbo_agent ./cmd/seed_tbo_agent

# ---- Runtime stage ----
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata wget \
 && adduser -D -u 10001 app
WORKDIR /app
COPY --from=build /out/ /app/
USER app

ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["/app/api"]
