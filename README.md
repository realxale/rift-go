# Rift Go Technical Documentation

<div align="center">
  
  <!-- Language Selection -->
  <sub>
    <a href="# русский">Русский</a> | 
    <a href="# english">English</a>
  </sub>
  
</div>

<br>

## 📖 Quick Overview

Full-stack real-time chat application with Go backend and React frontend, JWT auth, WebSocket, and Docker deployment.

---

## 🇷🇺 Русский

### Структура проекта

- **backend/main.go** - Main application entry point, router configuration
- **backend/internal/auth/** - Authentication module (models, handlers, business logic)
- **backend/internal/chat/** - Chat/room management module
- **backend/pkg/database/** - Database initialization and operations
- **frontend/src/** - React source files
- **frontend/package.json** - npm dependencies and scripts
- **.env** - Environment variables configuration

### API Contracts

**POST /auth/reg** - Register new user
- Request body: `{ "username": "string", "password": "string" }`
- Response: `201 Created` with `{"message": "successfully"}` or error

**POST /auth/auth** - User login
- Request body: `{ "username": "string", "password": "string" }`
- Response: `200 OK` with JWT token or `401 Unauthorized`

### Установка

#### Необходимые условия

1. **Go 1.25+** - https://go.dev/dl/
2. **Node.js 22+** - https://nodejs.org/
3. **PostgreSQL 15+** - https://www.postgresql.org/download/
4. **Git** - https://git-scm.com/downloads

#### Настройка бэкенда

```bash
# 1. Клонирование репозитория
git clone <repository-url>
cd rift-go

# 2. Переход в директорию бэкенда
cd backend

# 3. Установка зависимостей Go
go mod tidy

# 4. Настройка переменных окружения
cp .env.example .env
# Редактирование .env:
# DATABASE_URL=postgres://user:password@localhost:5432/riftgo
# JWT_SECRET=your-secret-key
# PORT=8080
# LIMIT=100  # Лимит WebSocket-соединений

# 5. Инициализация базы данных (создание таблиц)
go run .

# 6. Запуск сервера
go run .
```

#### Настройка фронтенда

```bash
# 1. Переход в директорию фронтенда
cd frontend

# 2. Установка зависимостей npm
npm install

# 3. Настройка окружения
echo "VITE_API_URL=http://localhost:8080" > .env

# 3. Запуск development-сервера
npm run dev

# Приложение доступно по адресу http://localhost:3000
```

#### Docker-развертывание

```bash
# From project root
docker compose -f backend/docker/docker-compose.yml up --build

# Службы будут:
# - Backend API: http://localhost:8080
# - Frontend: http://localhost:3000 (через Vite proxy)
```

### Ручной запуск

```bash
# 1. Build backend binary
cd backend
go build -o rift ./main.go

# 2. Build frontend
cd frontend
npm run build

# 3. Run backend
./rift

# 4. Serve frontend (from dist/ directory)
npx serve -s dist -l 3000
```

---

## 🇺🇸 English

### Project Structure

- **backend/main.go** - Main application entry point, router configuration
- **backend/internal/auth/** - Authentication module (models, handlers, business logic)
- **backend/internal/chat/** - Chat/room management module
- **backend/pkg/database/** - Database initialization and operations
- **frontend/src/** - React source files
- **frontend/package.json** - npm dependencies and scripts
- **.env** - Environment variables configuration

### API Contracts

**POST /auth/reg** - Register new user
- Request body: `{ "username": "string", "password": "string" }`
- Response: `201 Created` with `{"message": "successfully"}` or error

**POST /auth/auth** - User login
- Request body: `{ "username": "string", "password": "string" }`
- Response: `200 OK` with JWT token or `401 Unauthorized`

### Installation

#### Prerequisites

1. **Go 1.25+** - https://go.dev/dl/
2. **Node.js 22+** - https://nodejs.org/
3. **PostgreSQL 15+** - https://www.postgresql.org/download/
4. **Git** - https://git-scm.com/downloads

#### Backend Setup

```bash
# 1. Clone repository
git clone <repository-url>
cd rift-go

# 2. Navigate to backend
cd backend

# 3. Install Go dependencies
go mod tidy

# 4. Configure environment variables
cp .env.example .env
# Edit .env with:
# DATABASE_URL=postgres://user:password@localhost:5432/riftgo
# JWT_SECRET=your-secret-key
# PORT=8080
# LIMIT=100  # WebSocket connection limit

# 5. Initialize database (creates tables)
go run .

# 6. Start server
go run .
```

#### Frontend Setup

```bash
# 1. Navigate to frontend
cd frontend

# 2. Install npm dependencies
npm install

# 3. Configure environment
echo "VITE_API_URL=http://localhost:8080" > .env

# Start development server
npm run dev

# Application available at http://localhost:3000
```

#### Docker Deployment

```bash
# From project root
docker compose -f backend/docker/docker-compose.yml up --build

# Services will be:
# - Backend API: http://localhost:8080
# - Frontend: http://localhost:3000 (via Vite proxy)
```

### Manual Deployment

```bash
# 1. Build backend binary
cd backend
go build -o rift ./main.go

# 2. Build frontend
cd frontend
npm run build

# 3. Run backend
./rift

# 4. Serve frontend (from dist/ directory)
npx serve -s dist -l 3000
```