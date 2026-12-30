import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export const configured = !!(
  url &&
  key &&
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
// Incomplete cloud setups must never switch to a shared file.
const unconfigured = !url && !key && !process.env.SUPABASE_SERVICE_ROLE_KEY;
export const local = !process.env.VERCEL && unconfigured;
export const browserOnly = !!process.env.VERCEL && unconfigured;
export const admin = () =>
  createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
async function client() {
  const jar = await cookies();
  return createServerClient(url, key, {
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (cs) => {
        for (const { name, value, options } of cs)
          jar.set(name, value, options);
      },
    },
  });
}
export async function identity(req: Request, createGuest = false) {
  if (
    local &&
    ["localhost", "127.0.0.1"].includes(new URL(req.url).hostname) &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.get("host") || "")
  )
    return { id: "local", db: null };
  if (!configured) return null;
  const db = await client();
  const existing = await db.auth.getUser();
  let user = existing.data.user;
  if (
    !user &&
    createGuest &&
    (!existing.error || existing.error.name === "AuthSessionMissingError")
  ) {
    const guest = await db.auth.signInAnonymously();
    user = guest.data.user;
  }
  if (!user) return null;
  const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || (data.nextLevel === "aal2" && data.currentLevel !== "aal2"))
    return null;
  return { id: user.id, db };
}
export function originOK(req: Request) {
  return (
    req.headers.get("origin") ===
      new URL(req.url).protocol + "//" + req.headers.get("host") &&
    req.headers.get("sec-fetch-site") !== "cross-site"
  );
}
export const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
