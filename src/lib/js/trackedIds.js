const CUSTOM_ID = /^custom-[a-z0-9]{1,24}$/

export const isCustomId = (id) => typeof id === "string" && CUSTOM_ID.test(id)

export const isTrackedKey = (key) => /^\d+$/.test(key) || isCustomId(key)
