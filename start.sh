#!/usr/bin/env bash
#
# start.sh — быстрый запуск сервера Rift (rift-go)
#
# Режимы:
#   docker  (по умолчанию) — поднимает Postgres + бэкенд через Docker Compose
#   local    — только Postgres в Docker, бэкенд локально через `go run`
#
# Использование:
#   ./start.sh [--mode docker|local] [--build] [--down] [--port 8080]
#

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
DOCKER="$BACKEND/docker"
ENV_FILE="$ROOT/.env"
BACKEND_ENV="$BACKEND/.env"

MODE="docker"
BUILD=0
DOWN=0
PORT=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    docker|local) MODE="$1"; shift ;;
    --build) BUILD=1; shift ;;
    --down) DOWN=1; shift ;;
    --port) PORT="$2"; shift 2 ;;
    -h|--help)
      echo "Использование: $0 [--mode docker|local] [--build] [--down] [--port 8080]"
      echo ""
      echo "Режимы:"
      echo "  docker  — Postgres + бэкенд в Docker Compose (рекомендуется)"
      echo "  local   — Postgres в Docker, бэкенд локально (go run)"
      echo ""
      echo "Опции:"
      echo "  --build   пересобрать образ бэкенда (только для docker)"
      echo "  --down    остановить и удалить контейнеры"
      echo "  --port    порт для бэкенда (по умолчанию 8080)"
      exit 0
      ;;
    *) echo "Неизвестный аргумент: $1" >&2; exit 1 ;;
  esac
done

# --- Проверки ---------------------------------------------------------------

if ! command -v docker >/dev/null 2>&1; then
  echo "ОШИБКА: docker не найден. Установите Docker." >&2
  exit 1
fi

if [[ "$MODE" == "local" ]] && ! command -v go >/dev/null 2>&1; then
  echo "ОШИБКА: go не найден. Установите Go для режима local." >&2
  exit 1
fi

# --- Загрузка переменных окружения ------------------------------------------

load_env() {
  local f="$1"
  [[ -f "$f" ]] || return 0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%%#*}"
    line="${line%"${line##*[![:space:]]}"}"
    line="${line#"${line%%[![:space:]]}"}"
    [[ -z "$line" ]] && continue
    [[ "$line" != *=* ]] && continue
    local key="${line%%=*}"
    local val="${line#*=}"
    key="${key#"${key%%[![:space:]]}"}"
    key="${key%"${key##*[![:space:]]}"}"
    val="${val#"${val%%[![:space:]]}"}"
    val="${val%"${val##*[![:space:]]}"}"
    val="${val#\"}"
    val="${val%\"}"
    val="${val#\'}"
    val="${val%\'}"
    [[ -n "$key" ]] && export "$key=$val"
  done < "$f"
}

load_env "$ENV_FILE"
load_env "$BACKEND_ENV"

export DATABASE_URL="${DATABASE_URL:-postgres://postgres:password@localhost:5432/auth_db?sslmode=disable}"
export JWT_SECRET="${JWT_SECRET:-dasdasdwefafdsaefafdsaf}"
export REDIS_PASSWORD="${REDIS_PASSWORD:-}"
export REDIS_ADDRESS="${REDIS_ADDRESS:-localhost:6379}"
export LIMIT="${LIMIT:-400}"
export PORT="${PORT:-${PORT:-8080}}"

if [[ "$PORT" != :* ]]; then
  PORT=":$PORT"
fi
export PORT

# --- Вспомогательные функции ------------------------------------------------

wait_pg() {
  local host="${1:-localhost}"
  local port="${2:-5432}"
  echo "==> Ожидание PostgreSQL ($host:$port)…"
  for i in $(seq 1 30); do
    if docker exec rift-postgres pg_isready -h "$host" -p "$port" -U postgres -d auth_db >/dev/null 2>&1; then
      echo "   PostgreSQL готов"
      return 0
    fi
    sleep 1
  done
  echo "   PostgreSQL не поднялся за 30 сек" >&2
  return 1
}

run_docker() {
  echo "==> Режим: Docker Compose"
  cd "$DOCKER"

  if [[ "$DOWN" -eq 1 ]]; then
    docker compose down -v 2>/dev/null || true
    echo "==> Контейнеры остановлены"
    return 0
  fi

  ARGS=(up -d)
  [[ "$BUILD" -eq 1 ]] && ARGS+=(--build)

  echo "==> Запуск: docker compose ${ARGS[*]}"
  docker compose "${ARGS[@]}"

  wait_pg localhost 5432

  echo
  echo "=================================================="
  echo "Rift запущен (Docker)"
  echo "  API:  http://localhost:8080"
  echo "  WS:   ws://localhost:8080/connect?jwt=TOKEN"
  echo "  PG:   localhost:5432 (auth_db / postgres / password)"
  echo "  Логи: docker compose logs -f rift"
  echo "  Стоп: $0 --down"
  echo "=================================================="
}

run_local() {
  echo "==> Режим: Local (Go + Postgres в Docker)"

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

  wait_pg localhost 5432

  export DATABASE_URL="postgres://postgres:password@localhost:5432/auth_db?sslmode=disable"

  echo "==> Запуск бэкенда: go run .  (из $BACKEND)"
  echo "==> API: http://localhost:8080"
  echo
  cd "$BACKEND"
  go run .
}

# --- Запуск -----------------------------------------------------------------

case "$MODE" in
  docker) run_docker ;;
  local)  run_local ;;
  *)      echo "Режим '$MODE' не поддерживается" >&2; exit 1 ;;
esac