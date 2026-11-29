"use client";

import { useMemo } from "react";
import { Car } from "lucide-react";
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

const CAB_LABELS: Record<string, string> = { hatchback: "Hatchback", sedan: "Sedan", suv: "SUV" };

export default function PortalTransfersPage() {
  const { eventId, guestId, cart, loading, error, refresh } = useEventCart();

  const transfers = useMemo(() => [...(cart?.transfers ?? [])].sort(sortByStatus), [cart]);
  const confirmed = transfers.filter((t) => t.status !== "wishlist");

  if (loading && !cart) return <PortalLoading label="Loading transfers..." />;

  return (
    <div className="space-y-10 pb-20">
      <PortalPageHeader
        title="Local Transfers"
        subtitle="Ground transport arranged for your group during the event."
      />

      <ReadOnlyNotice>
        Your agent arranges cabs for airport pickups and local travel. Contact them to change vehicle types or counts.
      </ReadOnlyNotice>

      {error && !cart ? (
        <PortalError message={error} onRetry={refresh} />
      ) : transfers.length === 0 ? (
        <EmptySelection
          icon={<Car className="w-14 h-14" />}
          title="No transfers arranged yet"
          message="Cabs will appear here once your agent adds them for this event."
          eventId={eventId}
          guestId={guestId}
        />
      ) : (
        <>
          <SummaryBar
            stats={[
              { label: "Vehicle types", value: String(confirmed.length) },
              { label: "Cabs reserved", value: String(confirmed.reduce((n, t) => n + (t.quantity || 0), 0)) },
              { label: "Transfer cost", value: formatINR(confirmed.reduce((n, t) => n + itemTotal(t), 0)) },
            ]}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {transfers.map((item) => {
              const t = item.transfer_details ?? {};
              return (
                <div key={item.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex gap-5">
                  <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
                    <Car className="w-7 h-7 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 text-lg truncate">{t.car_model || "Transfer"}</p>
                        <p className="text-sm text-gray-500">{CAB_LABELS[t.cab_type] ?? t.cab_type ?? "Cab"}</p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="flex items-end justify-between mt-4">
                      <p className="text-sm text-gray-500">
                        {item.quantity} cab{item.quantity === 1 ? "" : "s"} × {formatINR(item.locked_price)}
                      </p>
                      <p className="text-lg font-black text-gray-900">{formatINR(itemTotal(item))}</p>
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
