import { createClient } from "@/lib/supabase/server";
import { isMissingStorefrontSchema } from "@/lib/storefront/validation";

export async function getStorefrontStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, access: "sign-in" as const };

  const { data, error } = await supabase.rpc("can_manage_storefront");
  if (error) {
    const missing = error.code === "PGRST202" || error.code === "42883";
    if (!missing) console.error("Storefront authorization failed", { code: error.code });
    return { supabase, access: missing ? "migration-required" as const : "unavailable" as const };
  }

  return { supabase, access: data === true ? "allowed" as const : "forbidden" as const };
}

export function storefrontAccessMessage(access: Exclude<Awaited<ReturnType<typeof getStorefrontStaff>>["access"], "allowed">) {
  switch (access) {
    case "sign-in": return "Sign in to manage the storefront.";
    case "forbidden": return "An active administrator or manager account is required.";
    case "migration-required": return "Apply Supabase migration 07 before managing the storefront.";
    case "unavailable": return "Storefront permissions could not be checked. Try again.";
  }
}

export function storefrontWriteError(code: string, fallback: string) {
  if (isMissingStorefrontSchema(code)) return "Apply Supabase migration 07 before managing the storefront.";
  if (code === "23505") return "That slug is already in use.";
  if (code === "42501") return "An active administrator or manager account is required.";
  console.error("Storefront admin operation failed", { code });
  return fallback;
}
