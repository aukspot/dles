<script>
  import { base } from "$app/paths"
  import { goto } from "$app/navigation"
  import { onMount } from "svelte"
  import { getSupabase } from "$lib/js/supabase.js"
  import { takeReturnPath, isEmailTabWaiting } from "$lib/stores/authStore.js"

  let errorMessage = ""
  let otherTabWaiting = false
  let returnPath = `${base}/`

  function friendlyError(message) {
    if (
      /code verifier|code_verifier|both auth code and code verifier/i.test(
        message,
      )
    ) {
      return "Open the sign-in link in the same browser you requested it from."
    }
    if (/expired|invalid/i.test(message)) {
      return "This sign-in link has expired or was already used. Request a new one."
    }
    return message
  }

  onMount(async () => {
    const query = new URLSearchParams(location.search)
    const hash = new URLSearchParams(location.hash.slice(1))
    const providerError =
      query.get("error_description") ?? hash.get("error_description")
    if (providerError) {
      errorMessage = friendlyError(providerError)
      return
    }

    const supabase = await getSupabase()
    if (!supabase) {
      errorMessage = "Sign in isn't available right now."
      return
    }

    const { error } = await supabase.auth.initialize()
    const { data } = await supabase.auth.getSession()
    if (error || !data.session) {
      errorMessage = friendlyError(error?.message ?? "Couldn't sign you in.")
      return
    }

    returnPath = takeReturnPath()
    if (await isEmailTabWaiting()) {
      otherTabWaiting = true
      return
    }
    goto(returnPath, { replaceState: true })
  })
</script>

<svelte:head>
  <title>Signing in - The Dles</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="callback">
  {#if errorMessage}
    <h1>Couldn't sign you in</h1>
    <p role="alert">{errorMessage}</p>
    <p><a href="{base}/">Back to home</a></p>
  {:else if otherTabWaiting}
    <h1>You're signed in</h1>
    <p role="status">
      Your other tab is signed in too. You can close this one and go back to it.
    </p>
    <p><a href={returnPath}>Keep using this tab</a></p>
  {:else}
    <p role="status">Signing you in...</p>
  {/if}
</div>

<style lang="postcss">
  .callback {
    @apply mx-auto max-w-md py-16 text-center;
  }

  h1 {
    @apply mb-3 text-xl font-bold;
  }

  p {
    @apply mb-3;
  }

  a {
    @apply underline;
  }
</style>
