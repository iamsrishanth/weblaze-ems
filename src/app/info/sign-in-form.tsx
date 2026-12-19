"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  KeyboardIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  LogInIcon,
} from "lucide-react";

/**
 * Inline sign-in form for the public /info landing page. Same Supabase
 * password flow as /login, but no "already signed in" probe: on this page we
 * already know the visitor has no session (they would have been redirected).
 */
export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        toast.error(signInError.message);
        return;
      }

      toast.success("Signed in successfully");
      // Return to where the visitor was bounced from (?redirect=/tasks),
      // otherwise the dashboard. Only same-origin paths are honoured.
      const target = new URLSearchParams(window.location.search).get(
        "redirect"
      );
      const safeTarget =
        target && target.startsWith("/") && !target.startsWith("//")
          ? target
          : "/dashboard";
      // Full navigation so the refreshed session cookie reaches the server.
      window.location.href = safeTarget;
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCapsLock(e: React.KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="info-email">Email</Label>
        <Input
          id="info-email"
          type="email"
          placeholder="you@weblaze.co.in"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="h-10 bg-white placeholder:text-slate-500"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="info-password">Password</Label>
        <div className="relative">
          <Input
            id="info-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={handleCapsLock}
            onKeyDown={handleCapsLock}
            onBlur={() => setCapsLockOn(false)}
            required
            aria-describedby={capsLockOn ? "info-caps-lock" : "info-form-help"}
            className="h-10 bg-white pr-10 placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-slate-400 transition-colors hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
          >
            {showPassword ? (
              <EyeOffIcon className="size-4" />
            ) : (
              <EyeIcon className="size-4" />
            )}
          </button>
        </div>
        <p
          id="info-caps-lock"
          aria-live="polite"
          className={
            capsLockOn
              ? "flex items-center gap-1.5 text-xs font-medium text-status-warning"
              : "sr-only"
          }
        >
          <KeyboardIcon className="size-3.5 shrink-0" />
          Caps Lock is on
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-status-negative/30 bg-status-negative/5 px-3 py-2 text-[13px] text-status-negative"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="h-10 w-full"
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2Icon className="size-4 animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            <LogInIcon className="size-4" />
            Sign in
          </>
        )}
      </Button>

      <p
        id="info-form-help"
        className="text-center text-xs leading-relaxed text-slate-500"
      >
        Accounts are created by a Weblaze administrator. First sign-in sends
        you straight to a password setup screen.
      </p>

      <p className="text-center text-xs text-slate-500">
        Trouble signing in?{" "}
        <Link
          href="/login"
          className="font-medium text-slate-700 underline-offset-2 hover:underline"
        >
          Open the full sign-in page
        </Link>
      </p>
    </form>
  );
}
