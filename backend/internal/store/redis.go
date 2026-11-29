package store

import (
	"context"
	"log"
	"time"

	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/config"
	"github.com/redis/go-redis/v9"
)

var RDB *redis.Client
var ctx = context.Background()

// InitRedis connects to Redis when REDIS_URL is set and reachable.
// Redis is optional: it returns false (and leaves RDB nil) when Redis is not
// configured or cannot be reached, so the app runs without caching and
// without background email delivery.
func InitRedis(cfg *config.Config) bool {
	if cfg.RedisAddr == "" {
		log.Println("ℹ️ REDIS_URL not set - running without Redis (no caching, no email delivery)")
		return false
	}

	opt, err := redis.ParseURL(cfg.RedisAddr)
	if err != nil {
		log.Printf("⚠️ Invalid REDIS_URL (%v) - running without Redis (no caching, no email delivery)", err)
		return false
	}

	client := redis.NewClient(opt)

	pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	if err := client.Ping(pingCtx).Err(); err != nil {
		log.Printf("⚠️ Could not reach Redis (%v) - running without Redis (no caching, no email delivery)", err)
		client.Close()
		return false
	}

	RDB = client
	log.Println("✅ Connected to Redis")

	// Set LFU strategy (some hosted providers, e.g. Upstash, do not allow this)
	if err := RDB.ConfigSet(ctx, "maxmemory-policy", "allkeys-lfu").Err(); err != nil {
		log.Println("ℹ️ Could not set Redis eviction policy (not allowed by this provider):", err)
	} else {
		log.Println("✅ Redis eviction policy set to allkeys-lfu")
	}
	return true
}
