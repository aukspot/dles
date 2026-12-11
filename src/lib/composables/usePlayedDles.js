import { playedDleIds, autoMarkPlayed } from "$lib/stores"
import { isLocalStorageAvailable } from "$lib/js/localStorage.js"
import { get } from "svelte/store"
import { recordPlayToday, removePlayToday } from "$lib/js/streaks.js"
import { stampPlayed, unstampPlayed } from "$lib/js/playedResets.js"

export function usePlayedDles() {

  function isPlayed(dle) {
    const currentPlayedDles = get(playedDleIds)
    return currentPlayedDles.includes(dle.id)
  }

  function markAsPlayed(dle, force = false) {
    // Check if auto-mark is enabled (unless force is true)
    if (!force && !get(autoMarkPlayed)) {
      return false
    }

    try {
      recordPlayToday(dle.id)
      const currentPlayedDles = get(playedDleIds)

      if (currentPlayedDles.includes(dle.id)) {
        return true // Already marked
      }

      const newPlayedDles = [...currentPlayedDles, dle.id]
      stampPlayed(dle.id)
      playedDleIds.set(newPlayedDles)

      if (isLocalStorageAvailable()) {
        localStorage.playedDles = JSON.stringify(newPlayedDles)
      }

      return true
    } catch (error) {
      console.error('Failed to mark dle as played:', error)
      return false
    }
  }

  function unmarkAsPlayed(dle) {
    try {
      removePlayToday(dle.id)
      const currentPlayedDles = get(playedDleIds)
      const newPlayedDles = currentPlayedDles.filter(id => id !== dle.id)

      unstampPlayed([dle.id])
      playedDleIds.set(newPlayedDles)

      if (isLocalStorageAvailable()) {
        localStorage.playedDles = JSON.stringify(newPlayedDles)
      }

      return true
    } catch (error) {
      console.error('Failed to unmark dle as played:', error)
      return false
    }
  }

  function resetPlayedDles() {
    const previousPlayedDles = get(playedDleIds)
    unstampPlayed(previousPlayedDles)
    playedDleIds.set([])
    if (isLocalStorageAvailable()) {
      localStorage.playedDles = JSON.stringify([])
    }
    return previousPlayedDles
  }

  function getPlayedCount() {
    return get(playedDleIds).length
  }

  return {
    isPlayed,
    markAsPlayed,
    unmarkAsPlayed,
    resetPlayedDles,
    getPlayedCount
  }
}
