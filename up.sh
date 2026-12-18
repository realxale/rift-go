#!/usr/bin/env bash
#
# up.sh — подъём проекта Rift (rift-go)
#
# Режимы:
#   docker  (по умолчанию) — Postgres + бэкенд через Docker Compose
#   local   — только Postgres в Docker, бэкенд локально через `go run`
#
# Использование:
#   ./up.sh [--mode docker|local] [--build] [--down]
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
DOCKER="$BACKEND/docker"

MODE="docker"
BUILD=0
DOWN=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    docker|local) MODE="$1"; shift ;;
    --build) BUILD=1; shift ;;
    --down) DOWN=1; shift ;;
    -h|--help)
      echo "Использование: $0 [--mode docker|local] [--build] [--down]"
      echo "  --mode   docker (по умолчанию) или local"
      echo "  --build  пересобрать образ бэкенда (только docker)"
      echo "  --down   остановить и удалить контейнеры"
      exit 0 ;;
    *) echo "Неизвестный аргумент: $1" >&2; exit 1 ;;
  esac
done

command -v docker >/dev/null 2>&1 || { echo "docker не найден" >&2; exit 1; }

if docker compose version >/dev/null 2>&1; then
  COMPOSE=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE=(docker-compose)
else
  echo "docker compose не найден" >&2; exit 1
fi

# Парсит простой KEY=VALUE (допускает пробелы вокруг =, игнорирует комментарии)
load_env() {
  local f="$1"
  [[ -f "$f" ]] || return 0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%%#*}"
    line="${line%"${line##*[![:space:]]}"}"
    line="${line#"${line%%[![:space:]]*}"}"
    [[ -z "$line" ]] && continue
    [[ "$line" != *=* ]] && continue
    local key="${line%%=*}"
    local val="${line#*=}"
    key="${key#"${key%%[![:space:]]*}"}"; key="${key%"${key##*[![:space:]]}"}"
    val="${val#"${val%%[![:space:]]*}"}"; val="${val%"${val##*[![:space:]]}"}"
    val="${val#\"}"; val="${val%\"}"
    val="${val#\'}"; val="${val%\'}"
    [[ -n "$key" ]] && export "$key=$val"
  done < "$f"
}

load_env "$ROOT/.env"
load_env "$BACKEND/.env"

export DATABASE_URL="${DATABASE_URL:-postgres://postgres:password@localhost:5432/auth_db?sslmode=disable}"
export JWT_SECRET="${JWT_SECRET:-dasdasdwefafdsaefafdsaf}"
export PORT="${PORT:-8080}"
export LIMIT="${LIMIT:-400}"

wait_pg() {
  echo "==> Ожидание PostgreSQL (rift-postgres:5432)…"
  for i in $(seq 1 30); do
    if docker exec rift-postgres pg_isready -U postgres -d auth_db >/dev/null 2>&1; then
      echo "   PostgreSQL готов"
      return 0
    fi
    sleep 1
  done
  echo "   PostgreSQL не поднялся за 30 сек" >&2; return 1
}

run_docker() {
  echo "==> Режим: Docker Compose"
  cd "$DOCKER"

  if [[ "$DOWN" -eq 1 ]]; then
    "${COMPOSE[@]}" down -v
    echo "==> Контейнеры остановлены"
    return 0
  fi

  ARGS=(up -d)
  [[ "$BUILD" -eq 1 ]] && ARGS+=(--build)

  echo "==> Запуск: ${COMPOSE[*]} ${ARGS[*]}"
  "${COMPOSE[@]}" "${ARGS[@]}"

  wait_pg

  echo
  echo "================================================"
  echo "Rift запущен (Docker)"
  echo "  API:  http://localhost:${PORT}"
  echo "  WS:   ws://localhost:${PORT}/connect?jwt=TOKEN"
  echo "  PG:   localhost:5432 (auth_db / postgres / password)"
  echo "  Логи: ${COMPOSE[*]} logs -f rift"
  echo "  Стоп: $0 --down"
  echo "================================================"
}

run_local() {
  echo "==> Режим: Local (Go + Postgres в Docker)"
  cd "$BACKEND"

  if [[ "$DOWN" -eq 1 ]]; then
    docker rm -f rift-postgres 2>/dev/null || true
    echo "==> Контейнер rift-postgres удалён"
    return 0
  fi

  if ! docker ps --format '{{.Names}}' | grep -qx rift-postgres; then
    echo "==> Запуск контейнера rift-postgres (postgres:16)…"
    docker run -d --name rift-postgres \
      -e POSTGRES_DB=auth_db \
      -e POSTGRES_USER=postgres \
      -e POSTGRES_PASSWORD=password \
      -p 5432:5432 \
      -v rift-pg-data:/var/lib/postgresql/data \
      postgres:16 >/dev/null
  else
    echo "==> Контейнер rift-postgres уже запущен"
  fi

  wait_pg

  export DATABASE_URL="postgres://postgres:password@localhost:5432/auth_db?sslmode=disable"

  echo "==> Запуск бэкенда: go run .  (из $BACKEND)"
  echo "==> API: http://localhost:${PORT}"
  echo
  go run .
}

case "$MODE" in
  docker) run_docker ;;
  local)  run_local ;;
  *)      echo "Режим '$MODE' не поддерживается" >&2; exit 1 ;;
esac
