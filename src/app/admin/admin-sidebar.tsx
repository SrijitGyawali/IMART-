"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreIcon } from "@/components/store-icon";
import { signOut } from "./actions";

const groups = [
  { label: "Operations", links: [
    { name: "Overview", path: "/admin", icon: "grid" },
    { name: "Orders", path: "/admin/orders", icon: "bag" },
    { name: "Inventory", path: "/admin/products", icon: "phone" },
    { name: "Sales & POS", path: "/admin/sales", icon: "payment" },
  ] },
  { label: "Store management", links: [
    { name: "Suppliers", path: "/admin/suppliers", icon: "truck" },
    { name: "Brands", path: "/admin/brands", icon: "shield" },
    { name: "Categories", path: "/admin/categories", icon: "grid" },
    { name: "Store content", path: "/admin/content", icon: "plus" },
  ] },
] as const;

export function AdminSidebar() {
  const pathname = usePathname();
  return <aside className="ops-sidebar print:hidden">
    <Link href="/admin" className="ops-brand" aria-label="iMart operations overview">
      <span className="ops-monogram">iM</span>
      <span><strong>iMart</strong><small>Store operations</small></span>
    </Link>
    <nav aria-label="Admin navigation" className="ops-navigation">
      {groups.map(group => <div className="ops-nav-group" key={group.label}>
        <p>{group.label}</p>
        {group.links.map(link => {
          const current = pathname === link.path || (link.path !== "/admin" && pathname.startsWith(link.path + "/"));
          return <Link href={link.path} key={link.path} aria-current={current ? "page" : undefined}>
            <StoreIcon name={link.icon} width={18} height={18} /><span>{link.name}</span>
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
