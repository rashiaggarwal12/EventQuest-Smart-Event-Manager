package handlers

import (
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/config"
	"github.com/hibiken/asynq"
	"gorm.io/gorm"
)

type Repository struct {
	App         *config.Config
	DB          *gorm.DB
	QueueClient *asynq.Client
}

// EmailEnabled reports whether emails can actually be delivered: it needs
// both the Redis-backed queue and the Google Apps Script email bridge.
func (m *Repository) EmailEnabled() bool {
	return m.QueueClient != nil && m.App != nil && m.App.GoogleScriptURL != ""
}

// NewRepository creates a new instance of the repository
func NewRepository(app *config.Config, db *gorm.DB, queueClient *asynq.Client) *Repository {
	return &Repository{
		App:         app,
		DB:          db,
		QueueClient: queueClient,
	}
}
