"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markNotificationRead, retryWhatsAppAlert, updateRepairBooking } from "./actions";

export function RefreshNotifications() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => { if (!document.hidden) router.refresh(); };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  return <button type="button" className="ops-button" onClick={() => router.refresh()}>Refresh</button>;
}

export function NotificationControls({ notificationId, unread, canSend, booking }: {
  notificationId: string;
  unread: boolean;
  canSend: boolean;
  booking?: { id: string; status: "new" | "confirmed" | "closed" };
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function apply(action: () => Promise<{ error?: string }>) {
    setError("");
    start(async () => {
      try {
        const result = await action();
        if (result.error) setError(result.error);
      } catch {
        setError("Could not complete this update. Try again.");
      }
    });
  }

  return <div>
    <div className="flex flex-wrap gap-2">
      {unread && <button type="button" className="ops-button" disabled={pending} onClick={() => apply(() => markNotificationRead(notificationId))}>Mark read</button>}
      {booking?.status === "new" && <button type="button" className="ops-button ops-primary" disabled={pending}
        onClick={() => apply(() => updateRepairBooking(booking.id, "confirmed"))}>Mark confirmed</button>}
      {booking && booking.status !== "closed" && <button type="button" className="ops-button" disabled={pending}
        onClick={() => apply(() => updateRepairBooking(booking.id, "closed"))}>Close request</button>}
      {canSend && <button type="button" className="ops-button" disabled={pending}
        onClick={() => apply(() => retryWhatsAppAlert(notificationId))}>Send WhatsApp alert</button>}
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
  </div>;
}
