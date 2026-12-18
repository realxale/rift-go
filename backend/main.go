package main

import (
	"backend/internal/auth"
	"backend/internal/chat"
	"backend/internal/fileload"
	"backend/pkg/database"
	"fmt"
	"github.com/gin-gonic/gin"
	"log"
	"net/http"
	"os"
)

func main() {

	port := os.Getenv("PORT")
	if port == "" {
		port = ":8080"
	} else if port[0] != ':' {
		port = ":" + port
	}
	r := gin.Default()

	// CORS middleware
	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization, JWT")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	})

	// Статический фронтенд
	r.StaticFile("/", "../frontend/index.html")
	r.Static("/static", "../frontend")

	// API
	r.POST("/auth/reg", auth.RegHandler)
	r.POST("/auth/auth", auth.AuthHandler)
	r.POST("/chats/room_create", chats.RoomCreateHandler)
	r.POST("/chats/room_sign", chats.RoomSignHandler)
	r.POST("/chats/manage", chats.ExitRoomHandler)
	r.POST("/chats/send", chats.SendHandler)
	r.POST("/chats/rooms_list", chats.RoomsListHandler)
	r.GET("/connect", chats.ConnectHandler)

	// File upload routes (обёрнуты как стандартные http.Handler)
	r.GET("/upload", gin.WrapH(http.HandlerFunc(fileload.HandleUpload)))
	r.GET("/download", gin.WrapH(http.HandlerFunc(fileload.HandleDownload)))
	r.POST("/room_files", gin.WrapH(http.HandlerFunc(fileload.HandleRoomFiles)))

	// Инициализация БД (все таблицы)
	database.InitAllTables()

	chats.InitLimit()
	err := r.Run(port)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Print("running")
}