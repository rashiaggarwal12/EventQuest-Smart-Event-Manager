"use client";

import { ReactNode, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Info } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { CartItemDetail, CartItemStatus } from "@/modules/cart/types";

/**
 * Shared building blocks for the event manager's read-only portal pages
 * (Flights & Travel, Catering & Meals, Local Transfers). The event manager
 * views what the agent has selected; all booking happens on the agent side.
 */

// Loads the event cart once the auth token is available.
export function useEventCart() {
  const params = useParams();
  const eventId = params.eventId as string;
  const guestId = params.guestId as string;
  const { cart, loading, error, fetchCart } = useCart();

  useEffect(() => {
    if (eventId) fetchCart(eventId);
  }, [eventId, fetchCart]);

  return { eventId, guestId, cart, loading, error, refresh: () => fetchCart(eventId) };
}

// Confirmed selections first, shortlisted (wishlist) last.
const STATUS_ORDER: Record<CartItemStatus, number> = { booked: 0, approved: 1, cart: 2, wishlist: 3 };
export const sortByStatus = (a: CartItemDetail, b: CartItemDetail) =>
  (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);

export const itemTotal = (item: CartItemDetail) =>
  (item.locked_price || 0) * (item.quantity || 0) + (item.tax_and_fees || 0);

export const formatINR = (n: number) =>
  `₹${Math.round(n || 0).toLocaleString("en-IN")}`;

export function formatDateTime(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PortalPageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="border-b border-gray-100 pb-8 mt-4">
      <h1 className="text-4xl font-black text-gray-900 tracking-tight">{title}</h1>
      <p className="text-gray-500 mt-2 font-medium">{subtitle}</p>
    </div>
  );
}

export function ReadOnlyNotice({ children }: { children: ReactNode }) {
  return (
    <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-6">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
          <Info className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="font-bold text-blue-900">Managed by your event coordinator</h3>
          <p className="text-sm text-blue-800/80 mt-1 leading-relaxed font-medium">{children}</p>
        </div>
      </div>
    </div>
  );
}

export function SummaryBar({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {stats.map((s) => (
        <div key={s.label} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">{s.label}</p>
          <p className="text-2xl font-black text-gray-900 mt-1">{s.value}</p>
        </div>
      ))}
    </div>
  );
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  booked: { label: "Booked", className: "bg-blue-50 text-blue-600" },
  approved: { label: "Approved", className: "bg-green-50 text-green-600" },
  cart: { label: "Selected", className: "bg-green-50 text-green-600" },
  wishlist: { label: "Shortlisted", className: "bg-yellow-50 text-yellow-700" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? { label: status, className: "bg-gray-100 text-gray-600" };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${s.className}`}>
      {s.label}
    </span>
  );
}

export function EmptySelection({
  icon,
  title,
  message,
  eventId,
  guestId,
}: {
  icon: ReactNode;
  title: string;
  message: string;
  eventId: string;
  guestId: string;
}) {
  return (
    <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
      <div className="w-16 h-16 text-gray-300 mx-auto mb-4 flex items-center justify-center">{icon}</div>
      <p className="text-gray-700 font-bold">{title}</p>
      <p className="text-gray-500 text-sm mt-1 max-w-md mx-auto">{message}</p>
      <Link
        href={`/events/${eventId}/portal/${guestId}/cart`}
        className="inline-block mt-6 text-sm font-bold text-blue-600 hover:text-blue-800"
      >
        View all event selections →
      </Link>
    </div>
  );
}

export function PortalLoading({ label }: { label: string }) {
  return (
    <div className="p-8 text-center text-gray-500 font-medium mt-4 text-xl">{label}</div>
  );
}

export function PortalError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="text-center py-16 bg-red-50 rounded-3xl border border-red-100">
      <p className="text-red-700 font-bold">Couldn&apos;t load selections</p>
      <p className="text-red-600/80 text-sm mt-1">{message}</p>
      <button
        onClick={onRetry}
        className="mt-4 px-4 py-2 bg-white border border-red-200 text-red-700 rounded-lg text-sm font-bold hover:bg-red-100"
      >
        Try again
      </button>
    </div>
  );
}
