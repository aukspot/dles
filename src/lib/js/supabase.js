import { browser } from "$app/environment"
// Namespace import so a missing var is undefined instead of a build error.
import * as publicEnv from "$env/static/public"

export const url = publicEnv.PUBLIC_SUPABASE_URL?.replace(/\/+$/, "")
export const key = publicEnv.PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const authConfigured = Boolean(url && key)
export const authEnabled = browser && authConfigured

let clientPromise = null

export function getSupabase() {
  if (!authEnabled) return Promise.resolve(null)
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, key, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        detectSessionInUrl: true,
      },
    }),
  )
  return clientPromise
}
