package handlers

import (
	"errors"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/models"
	"github.com/rashiaggarwal12/EventQuest-Smart-Event-Manager/backend/internal/utils"
	"gorm.io/gorm"
)

// Access control for event data.
//
// A logged-in user may work on an event only if they are:
//   - the agent who owns it (events.agent_id),
//   - its assigned event manager (events.event_manager_id), or
//   - a platform admin (role "tbo_agent").
//
// These run after middleware.Protected, which sets "userID" and "role".

const roleAdmin = "tbo_agent"

var errNoAccess = errors.New("no access to this event")

func currentUser(c *fiber.Ctx) (uuid.UUID, string) {
	id, _ := c.Locals("userID").(uuid.UUID)
	role, _ := c.Locals("role").(string)
	return id, role
}

// checkEventAccess returns nil when the current user may access the event,
// gorm.ErrRecordNotFound when the event does not exist, or errNoAccess.
// With ownerOnly, event managers are refused (agent owner or admin only).
func (m *Repository) checkEventAccess(c *fiber.Ctx, eventID uuid.UUID, ownerOnly bool) error {
	userID, role := currentUser(c)

	var ev models.Event
	if err := m.DB.Select("id", "agent_id", "event_manager_id").First(&ev, "id = ?", eventID).Error; err != nil {
		return err
	}

	if role == roleAdmin {
		return nil
	}
	if userID == uuid.Nil {
		return errNoAccess
	}
	if role == "agent" && ev.AgentID == userID {
		return nil
	}
	if !ownerOnly && role == "event_manager" && ev.EventManagerID == userID {
		return nil
	}
	return errNoAccess
}

// respondAccessError turns a checkEventAccess error into an HTTP response.
func respondAccessError(c *fiber.Ctx, err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return utils.ErrorResponse(c, fiber.StatusNotFound, "Event not found")
	}
	if errors.Is(err, errNoAccess) {
		return utils.ErrorResponse(c, fiber.StatusForbidden, "You do not have access to this event")
	}
	return utils.ErrorResponse(c, fiber.StatusInternalServerError, "Failed to check event access")
}

func (m *Repository) eventAccessFromParam(c *fiber.Ctx, ownerOnly bool) error {
	eventID, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid Event ID")
	}
	if err := m.checkEventAccess(c, eventID, ownerOnly); err != nil {
		return respondAccessError(c, err)
	}
	return c.Next()
}

// RequireEventAccess guards /events/:id/... routes: owner agent, event manager or admin.
func (m *Repository) RequireEventAccess(c *fiber.Ctx) error {
	return m.eventAccessFromParam(c, false)
}

// RequireEventOwner guards destructive /events/:id/... routes: owner agent or admin only.
func (m *Repository) RequireEventOwner(c *fiber.Ctx) error {
	return m.eventAccessFromParam(c, true)
}

// RequireGuestAccess guards /guests/:id/... routes using the guest's event.
func (m *Repository) RequireGuestAccess(c *fiber.Ctx) error {
	guestID, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid Guest ID")
	}
	var guest models.Guest
	if err := m.DB.Select("id", "event_id").First(&guest, "id = ?", guestID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return utils.ErrorResponse(c, fiber.StatusNotFound, "Guest not found")
		}
		return utils.ErrorResponse(c, fiber.StatusInternalServerError, "Failed to check guest access")
	}
	if err := m.checkEventAccess(c, guest.EventID, false); err != nil {
		return respondAccessError(c, err)
	}
	return c.Next()
}

// RequireAdmin guards platform-wide routes (global catalog edits, admin views).
func (m *Repository) RequireAdmin(c *fiber.Ctx) error {
	if _, role := currentUser(c); role != roleAdmin {
		return utils.ErrorResponse(c, fiber.StatusForbidden, "Admin access required")
	}
	return c.Next()
}
