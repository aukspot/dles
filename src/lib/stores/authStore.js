import { get, writable } from "svelte/store"
import { base } from "$app/paths"
import { getSupabase, authEnabled, url, key } from "$lib/js/supabase.js"
import { toasts } from "$lib/stores/toastStore.js"
import {
  startSync,
  stopSync,
  flushSync,
  forgetSyncState,
  clearSyncedData,
} from "$lib/js/sync.js"
import { favoriteIds, hiddenDleIds } from "$lib/stores"

export const user = writable(null)
export const authReady = writable(false)
export const showSignInModal = writable(false)

const HIDE_EMAIL_KEY = "hideAccountEmail"
function readHideEmail() {
  try {
    return localStorage.getItem(HIDE_EMAIL_KEY) === "true"
  } catch {
    return false
  }
}
export const hideEmail = writable(readHideEmail())
hideEmail.subscribe((value) => {
  try {
    localStorage.setItem(HIDE_EMAIL_KEY, String(value))
  } catch {}
})

const RETURN_KEY = "authReturnTo"

function toUser(authUser) {
  if (!authUser) return null
  const meta = authUser.user_metadata ?? {}
  return {
    id: authUser.id,
    email: authUser.email ?? null,
    name:
      meta.display_name ?? meta.full_name ?? meta.name ?? meta.user_name ?? null,
    avatarUrl: meta.avatar_url ?? meta.picture ?? null,
  }
}

let started = false
let removeLocalOnSignOut = false

function setUser(authUser) {
  const next = toUser(authUser)
  user.set(next)
  setTimeout(() => {
    if (next) startSync(next.id)
    else {
      stopSync({ signedOut: true, removeLocal: removeLocalOnSignOut })
      removeLocalOnSignOut = false
    }
  })
}

export async function initAuth() {
  if (started) return
  started = true

  const supabase = await getSupabase()
  if (!supabase) return

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION") return
    setUser(session?.user)
  })

  const { data } = await supabase.auth.getSession()
  user.set(toUser(data.session?.user))
  if (data.session) startSync(data.session.user.id)
  authReady.set(true)
  if (data.session) clearPendingEmail()
  else if (pendingEmail()) {
    answerEmailTabPings()
    showSignInModal.set(true)
  }
  watchForSignInPrompt()
}

const PROMPT_KEY = "signInPromptShown"

function watchForSignInPrompt() {
  try {
    if (localStorage.getItem(PROMPT_KEY)) return
  } catch {
    return
  }
  const unsubscribers = []
  const stop = () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  for (const store of [favoriteIds, hiddenDleIds]) {
    let previous = get(store).length
    unsubscribers.push(
      store.subscribe((ids) => {
        const added = ids.length > previous
        previous = ids.length
        if (!added || get(user)) return
        try {
          localStorage.setItem(PROMPT_KEY, "true")
        } catch { }
        setTimeout(stop)
        setTimeout(() => {
          toasts.show("Sign in to keep this on all your devices.", {
            duration: 8000,
            action: {
              label: "Sign in",
              onClick: () => showSignInModal.set(true),
            },
          })
        }, 1200)
      }),
    )
  }
}

function callbackUrl() {
  return `${location.origin}${base}/auth/callback/`
}

function saveReturnPath() {
  try {
    localStorage.setItem(RETURN_KEY, location.pathname + location.search)
  } catch { }
}

export function takeReturnPath() {
  let path = null
  try {
    path = localStorage.getItem(RETURN_KEY)
    localStorage.removeItem(RETURN_KEY)
  } catch { }
  return path && path.startsWith("/") && !path.startsWith("//")
    ? path
    : `${base}/`
}

let providersPromise = null

export function getEnabledProviders() {
  if (!authEnabled) return Promise.resolve({ email: false, oauth: [] })
  providersPromise ??= fetch(`${url}/auth/v1/settings`, {
    headers: { apikey: key },
  })
    .then(async (res) => {
      if (!res.ok) throw new Error(`settings ${res.status}`)
      const { external = {} } = await res.json()
      return {
        email: Boolean(external.email),
        oauth: ["google", "discord", "github"].filter((p) => external[p]),
      }
    })
    .catch(() => {
      providersPromise = null
      return { email: true, oauth: ["google", "discord", "github"] }
    })
  return providersPromise
}

export async function signInWith(provider) {
  const supabase = await getSupabase()
  if (!supabase) return { error: new Error("Sign in isn't available.") }
  saveReturnPath()
  return supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callbackUrl() },
  })
}

export async function signInWithEmail(email) {
  const supabase = await getSupabase()
  if (!supabase) return { error: new Error("Sign in isn't available.") }
  saveReturnPath()
  const result = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callbackUrl() },
  })
  if (!result.error) {
    savePendingEmail(email)
    answerEmailTabPings()
  }
  return result
}

const PENDING_KEY = "pendingEmailSignIn"
const PENDING_FOR = 60 * 60 * 1000

function savePendingEmail(email) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email, at: Date.now() }))
  } catch { }
}

export function clearPendingEmail() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch { }
}

export function pendingEmail() {
  try {
    const { email, at } = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null") ?? {}
    if (typeof email === "string" && Date.now() - at < PENDING_FOR) return email
  } catch { }
  clearPendingEmail()
  return null
}

export async function verifyEmailCode(email, code) {
  const supabase = await getSupabase()
  if (!supabase) return { error: new Error("Sign in isn't available.") }
  return supabase.auth.verifyOtp({ email, token: code, type: "email" })
}

const CHANNEL = "dles-auth"

let answering = null

function answerEmailTabPings(duration = 30 * 60 * 1000) {
  if (typeof BroadcastChannel === "undefined") return
  answering?.close()
  const channel = new BroadcastChannel(CHANNEL)
  channel.onmessage = (event) => {
    if (event.data === "ping") channel.postMessage("waiting")
  }
  setTimeout(() => {
    channel.close()
    if (answering === channel) answering = null
  }, duration)
  answering = channel
}

export function isEmailTabWaiting(timeout = 400) {
  if (typeof BroadcastChannel === "undefined") return Promise.resolve(false)
  return new Promise((resolve) => {
    const channel = new BroadcastChannel(CHANNEL)
    const done = (waiting) => {
      clearTimeout(timer)
      channel.close()
      resolve(waiting)
    }
    const timer = setTimeout(() => done(false), timeout)
    channel.onmessage = (event) => event.data === "waiting" && done(true)
    channel.postMessage("ping")
  })
}

export const MAX_NAME_LENGTH = 20

export async function updateDisplayName(name) {
  const supabase = await getSupabase()
  if (!supabase) return { error: new Error("Sign in isn't available.") }
  const { data, error } = await supabase.auth.updateUser({
    data: { display_name: name.trim().slice(0, MAX_NAME_LENGTH) || null },
  })
  if (!error) user.set(toUser(data.user))
  return { error }
}

export async function deleteAccount({ removeLocal = true } = {}) {
  const supabase = await getSupabase()
  if (!supabase) return { error: new Error("Sign in isn't available.") }
  const id = get(user)?.id
  stopSync()
  const { error } = await supabase.rpc("delete_my_account")
  if (error) {
    if (id) startSync(id)
    return { error }
  }
  forgetSyncState()
  if (removeLocal) clearSyncedData()
  await supabase.auth.signOut({ scope: "local" })
  toasts.show(
    removeLocal
      ? "Account deleted"
      : "Account deleted. Your data is still on this device.",
    { type: "success" },
  )
  return { error: null }
}

export async function signOut({ removeLocal = false } = {}) {
  const supabase = await getSupabase()
  if (!supabase) return
  await flushSync()
  removeLocalOnSignOut = removeLocal
  const { error } = await supabase.auth.signOut({ scope: "local" })
  if (error) {
    removeLocalOnSignOut = false
    toasts.show("Couldn't sign out. Try again.", { type: "error" })
    return
  }
  toasts.show("Signed out", { type: "success" })
}
