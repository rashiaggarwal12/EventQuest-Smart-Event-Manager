"use client";

import { useMemo } from "react";
import { UtensilsCrossed } from "lucide-react";
import {
  useEventCart,
  sortByStatus,
  itemTotal,
  formatINR,
  PortalPageHeader,
  ReadOnlyNotice,
  SummaryBar,
  StatusBadge,
  EmptySelection,
  PortalLoading,
  PortalError,
} from "@/components/legacy/portal/PortalSelections";

// dietary_tags / image_urls are jsonb arrays; tolerate strings or missing values.
const asArray = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);

// catering_menus.type is 'veg' | 'non-veg' | 'mixed' in the data.
const MENU_TYPES: Record<string, { label: string; text: string; dot: string }> = {
  veg: { label: "Veg", text: "text-green-700", dot: "bg-green-600" },
  "non-veg": { label: "Non-veg", text: "text-red-700", dot: "bg-red-600" },
  mixed: { label: "Veg & Non-veg", text: "text-amber-700", dot: "bg-amber-500" },
};

export default function PortalCateringPage() {
  const { eventId, guestId, cart, loading, error, refresh } = useEventCart();

  // Catering lives inside each hotel group of the cart.
  const groups = useMemo(
    () =>
      (cart?.hotels ?? [])
        .map((g) => ({ hotel: g.hotel_details ?? {}, items: [...(g.catering ?? [])].sort(sortByStatus) }))
        .filter((g) => g.items.length > 0),
    [cart],
  );
  const confirmed = groups.flatMap((g) => g.items).filter((i) => i.status !== "wishlist");

  if (loading && !cart) return <PortalLoading label="Loading catering..." />;

  return (
    <div className="space-y-10 pb-20">
      <PortalPageHeader
        title="Catering & Meals"
        subtitle="Meal plans selected for your group at the event venues."
      />

      <ReadOnlyNotice>
        Your agent selects catering packages with the hotel. Contact them about menu changes or dietary requirements.
      </ReadOnlyNotice>

      {error && !cart ? (
        <PortalError message={error} onRetry={refresh} />
      ) : groups.length === 0 ? (
        <EmptySelection
          icon={<UtensilsCrossed className="w-14 h-14" />}
          title="No catering selected yet"
          message="Meal plans will appear here once your agent adds them for this event."
          eventId={eventId}
          guestId={guestId}
        />
      ) : (
        <>
          <SummaryBar
            stats={[
              { label: "Meal plans", value: String(confirmed.length) },
              { label: "Plates", value: confirmed.reduce((n, i) => n + (i.quantity || 0), 0).toLocaleString("en-IN") },
              { label: "Catering cost", value: formatINR(confirmed.reduce((n, i) => n + itemTotal(i), 0)) },
            ]}
          />

          {groups.map(({ hotel, items }, idx) => (
            <section key={hotel.id ?? idx} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{hotel.name || "Venue"}</h2>
                {hotel.location && <p className="text-sm text-gray-500">{hotel.location}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {items.map((item) => {
                  const c = item.catering_details ?? {};
                  const tags = asArray(c.dietary_tags);
                  const image = asArray(c.image_urls)[0];
                  const menuType = MENU_TYPES[(c.type || "").toLowerCase()];
                  return (
                    <div key={item.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex">
                      {image ? (
                        <img src={image} alt={c.name || "Catering"} className="w-28 object-cover bg-gray-100 shrink-0" />
                      ) : (
                        <div className="w-28 bg-orange-50 flex items-center justify-center shrink-0">
                          <UtensilsCrossed className="w-8 h-8 text-orange-400" />
                        </div>
                      )}
                      <div className="flex-1 p-5 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-lg truncate">{c.name || "Catering Plan"}</p>
                            {c.type && (
                              <span className={`inline-flex items-center gap-1.5 text-xs font-bold mt-1 ${menuType?.text ?? "text-gray-600"}`}>
                                <span className={`w-2 h-2 rounded-full ${menuType?.dot ?? "bg-gray-400"}`} />
                                {menuType?.label ?? c.type}
                              </span>
                            )}
                          </div>
                          <StatusBadge status={item.status} />
                        </div>

                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {tags.map((t) => (
                              <span key={t} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex items-end justify-between mt-4">
                          <p className="text-sm text-gray-500">
                            {item.quantity.toLocaleString("en-IN")} plate{item.quantity === 1 ? "" : "s"} × {formatINR(item.locked_price)}
                          </p>
                          <p className="text-lg font-black text-gray-900">{formatINR(itemTotal(item))}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
