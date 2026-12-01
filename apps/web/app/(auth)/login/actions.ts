"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

// AuthState and its starting value live in ./auth-state: a "use server" file
// may only export async functions.
import type { AuthState } from "./auth-state";

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const rawNext = formData.get("next");
  const nextPath = safeNextPath(
    typeof rawNext === "string" ? rawNext : null,
    "/dashboard"
  );
  return { email, password, nextPath };
}

async function getRequestOrigin(): Promise<string | null> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // fall through to host headers
    }
  }
  const host = (h.get("x-forwarded-host") || h.get("host"))
    ?.split(",")[0]
    .trim();
  if (!host) return null;
  const protoHeader = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto =
    protoHeader === "http" || protoHeader === "https"
      ? protoHeader
      : host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https";
  try {
    return new URL(`${proto}://${host}`).origin;
  } catch {
    return null;
  }
}

export async function signInAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return {
      status: "error",
      message: "Not connected to Supabase yet — add your keys to .env.local first.",
    };
  }

  const { email, password, nextPath } = readCredentials(formData);

  if (!email || !password) {
    return { status: "error", message: "Enter both your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { status: "error", message: error.message };
  }

  redirect(nextPath);
}

export async function signUpAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return {
      status: "error",
      message: "Not connected to Supabase yet — add your keys to .env.local first.",
    };
  }

  const { email, password, nextPath } = readCredentials(formData);

  if (!email || !password) {
    return { status: "error", message: "Enter both your email and password." };
  }
  if (password.length < 6) {
    return { status: "error", message: "Password must be at least 6 characters." };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    ...(origin
      ? {
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        }
      : {}),
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  // If the project has email confirmation on (Supabase's default), signUp
  // succeeds but returns no session yet — the account exists, pending
  // confirmation. If confirmation is off, a session comes back immediately.
  if (data.user && !data.session) {
    return {
      status: "info",
      message: "Check your email to confirm your account, then sign in.",
    };
  }

  redirect(nextPath);
}
