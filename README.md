# Rift Go Technical Documentation

## Project Structure

### Location of Key Files

- **backend/main.go** - Main application entry point, router configuration
- **backend/internal/auth/** - Authentication module (models, handlers, business logic)
- **backend/internal/chat/** - Chat/room management module
- **backend/pkg/database/** - Database initialization and operations
- **frontend/src/** - React source files
- **frontend/package.json** - npm dependencies and scripts
- **.env** - Environment variables configuration

## API Contracts

### Authentication Endpoints

**POST /auth/reg** - Register new user
- Request body: `{ "username": "string", "password": "string" }`
- Response: `201 Created` with `{"message": "successfully"}` or error

**POST /auth/auth** - User login
- Request body: `{ "username": "string", "password": "string" }`
- Response: `200 OK` with JWT token or `401 Unauthorized`

### Chat Endpoints

**POST /chats/room_create** - Create chat room
- Request: `{ "jwt": "string", "room_name": "string", "room_type": "string", "access_type": "string" }`
- Response: Success code 101 via WebSocket

**POST /chats/room_sign** - Join or leave room
- Request: `{ "jwt": "string", "room_name": "string", "move": "leave|sign" }`
- Response: Success code 101

**POST /chats/send** - Send message
- Request: `{ "jwt": "string", "room_name": "string", "text": "string" }`
- Business: Validates text, parses JWT, persists to DB

**GET /connect** - WebSocket connection
- Establishes real-time communication
- Message types: room_create, send, manage_room, moderation, sync, profile_change

## Internal Functions & Signatures

### Authentication Package (`backend/internal/auth/`)

```go
// Models
type RegRequest struct {
    Username string `json:"username" binding:"required,min=5,max=20"`
    Password string `json:"password" binding:"required,min=5,max=20"`
}

type Claims struct {
    Username string `json:"username"`
    jwt.RegisteredClaims
}

// Utility Functions
func hashPassword(password string) (string, error)
    // Hashes password using bcrypt with default cost
    
func GenerateJWT(username string) (string, error)
    // Generates JWT token with 24-hour expiry
    
func ParseJWT(jwt_token string) (*Claims, error)
    // Parses and validates JWT token
    // Returns error if token is invalid or signing method mismatch
```

### Chat Package (`backend/internal/chat/`)

```go
// Room Management
func ManageRoomService(req SignRoomRequest) error
    // Parses JWT, performs room operation in DB
    // Returns nil if operation successful but result is false

// Message sending
func sendService(req SendReq) (error, bool)
    // Validates message text is not empty
    // Parses JWT, sends to DB
    // Returns (nil, true) on success, (error, false) on failure

// Data Structures
type SignRoomRequest struct {
    JWT      string `json:"jwt" binding:"required"`
    RoomName string `json:"room_name" binding:"required"`
    Token    string `json:"token"`
    Move     Move   `json:"move" binding:"required"`
}

type SendReq struct {
    JWT      string `json:"jwt" binding:"required"`
    RoomName string `json:"room_name" binding:"required"`
    Text     string `json:"text" binding:"required"`
}

type SyncRequest struct {
    JWT      string `json:"jwt" binding:"required"`
    LastTime string `json:"last_time" binding:"required"` // RFC3339 format
}
```

### File Operations (`backend/internal/fileload/`)

```go
func HandleUpload(w http.ResponseWriter, r *http.Request)
    // Handles file upload via GET /upload?path={filename}

func HandleDownload(w http.ResponseWriter, r *http.Request)
    // Handles file download via GET /download?path={filename}

func HandleRoomFiles(c *gin.Context)
    // Handles room file operations via POST /room_files
```

### Database Initialization (`pkg/database/`)

```go
func InitAllTables()
    // Creates all database tables on first run
```

## Installation Instructions

### Prerequisites

1. **Go 1.25+** - https://go.dev/dl/
2. **Node.js 22+** - https://nodejs.org/
3. **PostgreSQL 15+** - https://www.postgresql.org/download/
4. **Git** - https://git-scm.com/downloads

### Backend Setup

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

### Frontend Setup

```bash
# 1. Navigate to frontend
cd frontend

# 2. Install npm dependencies
npm install

# 3. Configure environment
echo "VITE_API_URL=http://localhost:8080" > .env

# 3. Start development server
npm run dev

# Application available at http://localhost:3000
```

### Docker Deployment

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