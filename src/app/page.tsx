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

  // Asymmetric JWT signing keys are configured, so this verifies the token
  // locally against the cached JWKS instead of calling the Auth server.
  const { data } = await supabase.auth.getClaims();

  if (data?.claims?.sub) {
    redirect("/dashboard");
  }

  redirect("/info");
}
