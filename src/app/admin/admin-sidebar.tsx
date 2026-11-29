"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreIcon } from "@/components/store-icon";
import { signOut } from "./actions";

const groups = [
  { label: "Operations", links: [
    { name: "Overview", path: "/admin", icon: "grid" },
    { name: "Orders", path: "/admin/orders", icon: "bag" },
    { name: "Notifications", path: "/admin/notifications", icon: "bell" },
    { name: "Inventory", path: "/admin/products", icon: "phone" },
    { name: "Sales & POS", path: "/admin/sales", icon: "payment" },
    { name: "Repairs", path: "/admin/repairs", icon: "headset" },
    { name: "Chat", path: "/admin/chat", icon: "chat" },
  ] },
  { label: "Store management", links: [
    { name: "Suppliers", path: "/admin/suppliers", icon: "truck" },
    { name: "Brands", path: "/admin/brands", icon: "shield" },
    { name: "Categories", path: "/admin/categories", icon: "grid" },
    { name: "Store content", path: "/admin/content", icon: "plus" },
  ] },
] as const;

export function AdminSidebar({ unreadNotifications = 0 }: { unreadNotifications?: number }) {
  const pathname = usePathname();
  return <aside className="ops-sidebar print:hidden">
    <Link href="/admin" className="ops-brand" aria-label="iMart operations overview">
      <Image src="/brand/imart-logo.png" alt="" width={44} height={44} className="ops-monogram" priority />
      <span><strong>iMart</strong><small>Store operations</small></span>
    </Link>
    <nav aria-label="Admin navigation" className="ops-navigation">
      {groups.map(group => <div className="ops-nav-group" key={group.label}>
        <p>{group.label}</p>
        {group.links.map(link => {
          const current = pathname === link.path || (link.path !== "/admin" && pathname.startsWith(link.path + "/"));
          return <Link href={link.path} key={link.path} aria-current={current ? "page" : undefined}>
            <StoreIcon name={link.icon} width={18} height={18} /><span>{link.name}</span>
            {link.path === "/admin/notifications" && unreadNotifications > 0 && (
              <span className="ml-auto rounded-full bg-white/15 px-2 text-xs" aria-label={`${unreadNotifications} unread`}>
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            )}
          </Link>;
        })}
      </div>)}
    </nav>
    <div className="ops-sidebar-footer">
      <Link href="/">View storefront <StoreIcon name="arrow" width={15} /></Link>
      <form action={signOut}><button type="submit">Sign out</button></form>
    </div>
  </aside>;
}
