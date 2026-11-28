import Link from "next/link";
import { redirect } from "next/navigation";
import { notificationReference, repairWindows, type NotificationKind, type RepairWindow, type WhatsAppState } from "@/lib/store-notifications";
import { whatsappAlertsConfigured } from "@/lib/whatsapp-notifications";
import { getStorefrontStaff, storefrontAccessMessage } from "../content/staff";
import { NotificationControls, RefreshNotifications } from "./controls";

const perPage = 30;
const nepalTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", dateStyle: "medium", timeStyle: "short" });
const nepalDay = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", dateStyle: "long" });
const deliveryLabels: Record<WhatsAppState, string> = {
  queued: "WhatsApp queued",
  sending: "WhatsApp sending",
  accepted: "Accepted by WhatsApp",
  failed: "WhatsApp rejected the alert",
  uncertain: "WhatsApp delivery unconfirmed",
};

type Notification = {
  id: string;
  kind: NotificationKind;
  subject_id: string;
  reference: number;
  created_at: string;
  read_at: string | null;
  whatsapp_state: WhatsAppState;
};

type RepairBooking = {
  id: string;
  customer_name: string;
  phone: string;
  device: string;
  issue: string;
  preferred_date: string;
  preferred_window: RepairWindow;
  status: "new" | "confirmed" | "closed";
};

export default async function NotificationsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; kind?: string }>;
}) {
  const [{ supabase, access }, params] = await Promise.all([getStorefrontStaff(), searchParams]);
  if (access === "sign-in") redirect("/admin/login");
  const kind = params.kind === "order" || params.kind === "repair" ? params.kind : "";
  const page = typeof params.page === "string" && /^\d{1,4}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1;
  const configured = whatsappAlertsConfigured();
  const notificationUrl = (next: number, filter = kind) => {
    const query = new URLSearchParams();
    if (filter) query.set("kind", filter);
    if (next > 1) query.set("page", String(next));
    return query.size ? `/admin/notifications?${query}` : "/admin/notifications";
  };

  let query = supabase.from("store_notifications")
    .select("id,kind,subject_id,reference,created_at,read_at,whatsapp_state", { count: "exact" })
    .order("created_at", { ascending: false }).order("id").range((page - 1) * perPage, page * perPage - 1);
  if (kind) query = query.eq("kind", kind);
  const result = access === "allowed" ? await query.returns<Notification[]>() : null;
  if (page > 1 && result?.error?.code === "PGRST103") redirect(notificationUrl(1));
  const rows = result?.data ?? [];
  const repairIds = rows.filter(row => row.kind === "repair").map(row => row.subject_id);
  const repairs = repairIds.length ? await supabase.from("repair_bookings")
    .select("id,customer_name,phone,device,issue,preferred_date,preferred_window,status")
    .in("id", repairIds).returns<RepairBooking[]>() : null;
  const byId = new Map((repairs?.data ?? []).map(repair => [repair.id, repair]));
  const pages = Math.max(1, Math.ceil((result?.count ?? 0) / perPage));

  return <main className="ops-page w-full max-w-5xl!">
    <header className="ops-page-heading">
      <div>
        <h1>Notifications</h1>
        <p className="ops-subtitle">New online orders and repair appointment requests.</p>
      </div>
      {access === "allowed" && !result?.error && <RefreshNotifications />}
    </header>
    {access !== "allowed" ? <p role="alert">{storefrontAccessMessage(access)}</p>
      : result?.error ? <p role="alert" className="text-sm text-muted">
        {result.error.code === "PGRST205" ? "Apply Supabase migration 09 to enable notifications." : "Could not load notifications. Refresh to try again."}
      </p>
      : <>
        <nav aria-label="Notification types" className="mb-4 flex flex-wrap gap-2">
          <Link className={`ops-button ${!kind ? "ops-primary" : ""}`} aria-current={!kind ? "page" : undefined} href={notificationUrl(1, "")}>All</Link>
          <Link className={`ops-button ${kind === "order" ? "ops-primary" : ""}`} aria-current={kind === "order" ? "page" : undefined} href={notificationUrl(1, "order")}>Orders</Link>
          <Link className={`ops-button ${kind === "repair" ? "ops-primary" : ""}`} aria-current={kind === "repair" ? "page" : undefined} href={notificationUrl(1, "repair")}>Repair requests</Link>
        </nav>
        {!configured && <p className="ops-subtitle mb-4">WhatsApp delivery needs a configured Business sender and template.</p>}
        {repairs?.error && <p className="mb-4 text-sm text-red-700" role="alert">Repair details could not be loaded.</p>}
        {rows.length === 0 ? <p className="rounded-xl border border-border bg-white p-5 text-sm">No notifications yet.</p>
          : <ul className="grid gap-3">
            {rows.map(row => {
              const repair = byId.get(row.subject_id);
              const reference = notificationReference(row.kind, row.reference);
              return <li key={row.id} className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{row.kind === "order" ? "Online order" : "Repair request"} {reference}</h2>
                    <time dateTime={row.created_at} className="text-xs text-muted">{nepalTime.format(new Date(row.created_at))} NPT</time>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!row.read_at && <span className="ops-status" data-tone="warning">Unread</span>}
                    {configured && <span className="ops-status" data-tone={row.whatsapp_state === "accepted" ? "success" : "neutral"}>{deliveryLabels[row.whatsapp_state]}</span>}
                  </div>
                </div>
                {row.kind === "order" && <Link href={`/admin/orders/${row.subject_id}`} className="ops-button justify-self-start">Open order</Link>}
                {repair && <div className="grid gap-2 rounded-lg bg-surface p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{repair.device}</strong>
                    <span className="ops-status" data-tone={repair.status === "confirmed" ? "success" : "neutral"}>{repair.status === "new" ? "Awaiting confirmation" : repair.status === "confirmed" ? "Confirmed" : "Closed"}</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words">{repair.issue}</p>
                  <p><span className="font-medium">Preferred visit</span> · {nepalDay.format(new Date(`${repair.preferred_date}T12:00:00+05:45`))}, {repairWindows[repair.preferred_window]}</p>
                  <p>{repair.customer_name} · <a className="text-accent underline" href={`tel:${repair.phone}`}>{repair.phone}</a></p>
                </div>}
                <NotificationControls notificationId={row.id} unread={!row.read_at}
                  canSend={configured && (row.whatsapp_state === "queued" || row.whatsapp_state === "failed")} booking={repair} />
              </li>;
            })}
          </ul>}
        {pages > 1 && <nav aria-label="Notification pages" className="ops-pager">
          <span>Page {page} of {pages}</span>
          {page > 1 && <Link className="ops-button" href={notificationUrl(page - 1)}>Previous</Link>}
          {page < pages && <Link className="ops-button" href={notificationUrl(page + 1)}>Next</Link>}
        </nav>}
      </>}
  </main>;
}
