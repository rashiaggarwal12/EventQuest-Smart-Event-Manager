"use client";

import { useMemo } from "react";
import { Plane, ArrowRight } from "lucide-react";
import {
  useEventCart,
  sortByStatus,
  itemTotal,
  formatINR,
  formatDateTime,
  PortalPageHeader,
  ReadOnlyNotice,
  SummaryBar,
  StatusBadge,
  EmptySelection,
  PortalLoading,
  PortalError,
} from "@/components/legacy/portal/PortalSelections";

function duration(dep?: string, arr?: string) {
  if (!dep || !arr) return null;
  const mins = Math.round((new Date(arr).getTime() - new Date(dep).getTime()) / 60000);
  if (!isFinite(mins) || mins <= 0) return null;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function PortalFlightsPage() {
  const { eventId, guestId, cart, loading, error, refresh } = useEventCart();

  const flights = useMemo(() => [...(cart?.flights ?? [])].sort(sortByStatus), [cart]);
  const confirmed = flights.filter((f) => f.status !== "wishlist");

  if (loading && !cart) return <PortalLoading label="Loading flights..." />;

  return (
    <div className="space-y-10 pb-20">
      <PortalPageHeader
        title="Flights & Travel"
        subtitle="Flights arranged for your group's travel to and from the event."
      />

      <ReadOnlyNotice>
        Your agent books flights for the group. Contact them to change routes, timings or seat counts.
      </ReadOnlyNotice>

      {error && !cart ? (
        <PortalError message={error} onRetry={refresh} />
      ) : flights.length === 0 ? (
        <EmptySelection
          icon={<Plane className="w-14 h-14" />}
          title="No flights arranged yet"
          message="Flights will appear here once your agent adds them for this event."
          eventId={eventId}
          guestId={guestId}
        />
      ) : (
        <>
          <SummaryBar
            stats={[
              { label: "Flights", value: String(confirmed.length) },
              { label: "Seats reserved", value: String(confirmed.reduce((n, f) => n + (f.quantity || 0), 0)) },
              { label: "Travel cost", value: formatINR(confirmed.reduce((n, f) => n + itemTotal(f), 0)) },
            ]}
          />

          <div className="space-y-4">
            {flights.map((item) => {
              const f = item.flight_details ?? {};
              const dur = duration(f.departure_time, f.arrival_time);
              return (
                <div key={item.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    {/* Airline */}
                    <div className="flex items-center gap-4 md:w-56 shrink-0">
                      <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                        <Plane className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{f.airline_name || "Flight"}</p>
                        <p className="text-sm text-gray-500">{f.flight_number || item.ref_id.slice(0, 8)}</p>
                      </div>
                    </div>

                    {/* Route */}
                    <div className="flex-1 flex items-center gap-4">
                      <div>
                        <p className="text-2xl font-black text-gray-900">{f.departure_code || "—"}</p>
                        <p className="text-xs text-gray-500">{formatDateTime(f.departure_time)}</p>
                      </div>
                      <div className="flex-1 flex flex-col items-center text-gray-400">
                        <span className="text-xs font-medium">{dur ?? ""}</span>
                        <div className="w-full flex items-center gap-1">
                          <div className="flex-1 border-t border-dashed border-gray-300" />
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-black text-gray-900">{f.arrival_code || "—"}</p>
                        <p className="text-xs text-gray-500">{formatDateTime(f.arrival_time)}</p>
                      </div>
                    </div>

                    {/* Seats & price */}
                    <div className="md:w-44 md:text-right shrink-0 space-y-1">
                      <StatusBadge status={item.status} />
                      <p className="text-lg font-black text-gray-900">{formatINR(itemTotal(item))}</p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} seat{item.quantity === 1 ? "" : "s"} × {formatINR(item.locked_price)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
