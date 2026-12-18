# Rift Go

Full-stack application for real-time chat with WebSocket connectivity, JWT authentication, and Docker deployment.

---

## Project Structure

```
rift-go/
├── backend/      # Go backend service
├── frontend/     # React web client
├── .env          # Environment variables
├── start.sh      # Startup script
└── up.sh         # Script to bring up Docker services
```

---

## Backend (Go)

### Description
Go backend for realtime chat with JWT authentication, PostgreSQL database, and WebSocket support.

### Features
- **auth-service**: Registration, login, JWT validation
- **chat-service**: Rooms, participants, messages, WebSocket connectivity
- **TUI client**: Simple terminal-based client
- **Docker support**: Dockerfile and docker-compose.yml for easy deployment

### Technology Stack
- Go 1.25
- Gin Web Framework
- Gorilla WebSocket
- PostgreSQL with pgx/pgxpool
- JWT for authentication
- Redis for additional features

### Quick Start

#### Via Docker Compose
```bash
docker compose -f backend/docker/docker-compose.yml up --build
```

API will be available at `http://localhost:8080`.

#### Locally
Requires PostgreSQL and environment variables:
- `DATABASE_URL` - Database connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `PORT` - Server port (default: `8080`)
- `LIMIT` - WebSocket connection limit

```bash
go run .
```

### Main Endpoints
- `POST /auth/reg` - Register new user
- `POST /auth/auth` - User login
- `POST /chats/room_create` - Create chat room
- `POST /chats/room_sign` - Join room
- `POST /chats/manage` - Room management
- `POST /chats/send` - Send message
- `GET /connect` - WebSocket connection

### TUI Client
```bash
go run ./cmd/tui
```
Default uses `http://localhost:8080`. For different address set `RIFT_BASE_URL` environment variable.

### Docker
- `backend/Dockerfile` - Go application container
- `backend/docker-compose.yml` - Complete service setup with database and redis

---

## Frontend (React)

### Description
Modern React web client for the Rift Go chat application.

### Technology Stack
- React 19
- Vite 6 (dev server)
- TypeScript
- Zod for schema validation
- Lucide React for icons
- Vitest for testing

### Quick Start

```bash
# Install dependencies
npm install

# Development server (hosts on all interfaces)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Available Scripts
- `dev` - Start Vite dev server
- `build` - Type-check and build
- `preview` - Preview production build
- `test` - Run Vitest tests

---

## Environment Configuration

Copy `.env` and configure the following variables:

### Backend (.env)
```
DATABASE_URL=postgres://user:password@localhost:5432/riftgo
JWT_SECRET=your-super-secret-key
PORT=8080
LIMIT=100  # Optional WebSocket connection limit
```

### Frontend (.env - create if needed)
```
VITE_API_URL=http://localhost:8080
```

---

## Development

### Backend Development
```bash
cd backend
go mod tidy
go run .
```

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

### Docker Development
```bash
docker compose -f backend/docker/docker-compose.yml up --build -d
```

---

## Deployment

### Using Docker Compose
```bash
docker compose -f backend/docker/docker-compose.yml up -d
```

### Manual Deployment
1. Build the Go binary: `go build -o rift ./main.go`
2. Start the frontend: `npm run build` and serve `dist/`
3. Configure reverse proxy or run directly

---

## Directory Summary

| Directory | Purpose |
|-----------|---------|
| `backend/` | Go source code, Docker files, API logic |
| `frontend/` | React client, Vite config, TypeScript |
| `.env` | Environment variables for both services |
| `start.sh` | Script to start both backend and frontend |
| `up.sh` | Script to bring up Docker services |
| `meta/` | Metadata configuration files |
```

---

## Полезные команды

```bash
# Просмотр текущего состояния
git status

# Добавление изменений
git add .

# Создание коммита
git commit -m "Описание изменений"

# Запуск через скрипты
./start.sh
./up.sh
```
