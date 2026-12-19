import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Root entry.
 *
 * Signed in  -> /dashboard
 * Signed out -> /info, the public landing page with the sign-in form
 *               (replaces the bare redirect to /login).
 */
export default async function HomePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  redirect("/info");
}
