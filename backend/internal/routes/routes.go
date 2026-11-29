package routes

import (
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/config"
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/handlers"
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/middleware"

	// "github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/middleware"
	"github.com/gofiber/fiber/v2"
)

// SetupRoutes configures all application routes
func SetupRoutes(app *fiber.App, cfg *config.Config, repo *handlers.Repository) {

	// --- Health Route ---

	// --- Health Route ---
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status": "ok",
			"env":    cfg.Env,
		})
	})

	// API v1 group
	api := app.Group("/api/v1")

	// -----------------------------
	// Public Routes
	// -----------------------------
	api.Post("/auth/signup", repo.SignupHandler)
	api.Post("/auth/login", repo.LoginHandler)
	api.Post("/agents/onboarding", repo.SignupHandler) // legacy support

	// -----------------------------
	// Location Routes (Public)
	// -----------------------------
	locations := api.Group("/locations")
	locations.Get("/countries", repo.GetCountries)
	locations.Get("/cities", repo.GetCities)

	// -----------------------------
	// Protected Routes (ENV Based)
	// -----------------------------
	var protected fiber.Router

	protected = api.Group("/", middleware.Protected)

	// Authenticated user
	protected.Get("/me", repo.GetMe)

	// Dashboard
	protected.Get("/dashboard/metrics", repo.GetMetrics)

	// -----------------------------
	// Event Routes
	// -----------------------------
	// Access rules:
	//   access = the event's agent, its event manager, or an admin
	//   owner  = the event's agent or an admin
	access := repo.RequireEventAccess
	owner := repo.RequireEventOwner

	events := protected.Group("/events")
	events.Get("/", repo.GetEvents)    // lists only the caller's own events
	events.Post("/", repo.CreateEvent) // creates an event owned by the caller
	events.Get("/:id", access, repo.GetEvent)
	events.Put("/:id", access, repo.UpdateEvent)
	events.Delete("/:id", owner, repo.DeleteEvent)
	events.Get("/:id/venues", access, repo.GetEventVenues)
	events.Get("/:id/allocations", access, repo.GetEventAllocations)
	events.Post("/:id/guests", access, repo.CreateGuest)
	events.Post("/:id/auto-allocate", access, repo.AutoAllocate)
	events.Get("/:id/guests", access, repo.GetGuests)
	events.Post("/:id/event-manager", owner, repo.AssignEventManager)
	events.Post("/:id/send-invites", access, repo.SendInvites)
	events.Post("/:id/finalize", access, repo.FinalizeRooms)
	events.Post("/:id/reopen", access, repo.ReopenAllocation)
	events.Post("/:id/ai-allocate", access, repo.AIAllocate) // Read-only AI suggestion engine

	// Cart Routes
	events.Get("/:id/cart", access, repo.GetEventCart)
	events.Post("/:id/cart", access, repo.AddToCart)
	events.Post("/:id/cart/bulk", access, repo.BulkAddToCart)
	events.Patch("/:id/cart/:cartItemId", access, repo.UpdateCartItem)
	events.Delete("/:id/cart/:cartItemId", access, repo.RemoveFromCart)
	events.Delete("/:id/cart/hotel/:hotelId", access, repo.RemoveHotelGroupFromCart)
	events.Post("/:id/cart/approve", access, repo.UpdateCartStatus)

	// --- Event-Specific Flight Booking Routes ---
	events.Get("/:id/flights", access, repo.GetEventFlightBookings)
	events.Post("/:id/flights/book", access, repo.BookFlightForEvent)
	events.Delete("/:id/flights/:booking_id", access, repo.CancelFlightBooking)

	// --- Event-Specific Transfer Booking Routes ---
	events.Get("/:id/transfers", access, repo.GetEventTransferBookings)
	events.Post("/:id/transfers/book", access, repo.BookTransferForEvent)
	events.Delete("/:id/transfers/:booking_id", access, repo.CancelTransferBooking)

	// -----------------------------
	// Guest Routes (access checked through the guest's event)
	// -----------------------------
	guestAccess := repo.RequireGuestAccess
	guests := protected.Group("/guests")
	guests.Get("/:id", guestAccess, repo.GetGuest)
	guests.Patch("/:id", guestAccess, repo.UpdateGuest)
	guests.Delete("/:id", guestAccess, repo.DeleteGuest)
	guests.Post("/:id/subguests", guestAccess, repo.AddSubGuest)

	// -----------------------------
	// Allocation Routes (placeholders, admin only until implemented)
	// -----------------------------
	allocations := protected.Group("/allocations", repo.RequireAdmin)
	allocations.Post("/", repo.CreateAllocation)
	allocations.Put("/:id", repo.UpdateAllocation)

	// -----------------------------
	// Global Flight & Transfer Catalog (read: any user, write: admin)
	// -----------------------------
	admin := repo.RequireAdmin

	flights := protected.Group("/flights")
	flights.Get("/locations", repo.GetFlightLocations)
	flights.Get("/", repo.GetAllFlights)
	flights.Get("/:id", repo.GetFlight)
	flights.Post("/", admin, repo.CreateFlight)
	flights.Put("/:id", admin, repo.UpdateFlight)
	flights.Delete("/:id", admin, repo.DeleteFlight)

	transfers := protected.Group("/transfers")
	transfers.Get("/", repo.GetAllTransfers)
	transfers.Get("/:id", repo.GetTransfer)
	transfers.Post("/", admin, repo.CreateTransfer)
	transfers.Put("/:id", admin, repo.UpdateTransfer)
	transfers.Delete("/:id", admin, repo.DeleteTransfer)

	// -----------------------------
	// Hotel Routes (Public)
	// -----------------------------
	hotels := protected.Group("/hotels")
	hotels.Get("/", repo.GetHotelsByCity)
	hotels.Get("/:id", repo.GetHotel)
	hotels.Get("/:hotelCode/rooms", repo.GetRoomsByHotel)
	hotels.Get("/:hotelCode/banquets", repo.GetBanquetsByHotel)
	hotels.Get("/:hotelCode/catering", repo.GetCateringByHotel)

	// -----------------------------
	// Negotiation Routes
	// -----------------------------
	negotiation := api.Group("/negotiation")
	negotiation.Post("/init", middleware.Protected, repo.StartNegotiation)
	negotiation.Post("/counter", repo.SubmitCounterOffer) // Public access via share_token
	negotiation.Get("/:id/diff", repo.GetNegotiationDiff) // Public or Protected? Let's keep public for hotel view
	negotiation.Post("/lock", middleware.Protected, repo.LockDeal)
	negotiation.Get("/token/:token", repo.GetNegotiationByToken) // Resolve share_token to session

	// --- TBO Admin Routes ---
	adminGroup := protected.Group("/admin", repo.RequireAdmin)
	adminGroup.Get("/negotiations", repo.GetAllNegotiations)
}
