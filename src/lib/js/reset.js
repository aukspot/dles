const DAY = 86400

export const resetZone = (reset) =>
  reset.timezone === "Local" ? undefined : reset.timezone

export function wallSeconds(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(ms))
  const get = (type) => +parts.find((p) => p.type === type).value
  return get("hour") * 3600 + get("minute") * 60 + get("second")
}

export function parseTime(time) {
  const [h, m = 0] = time.split(":").map(Number)
  return h * 3600 + m * 60
}

export function secondsToReset(reset, now = Date.now()) {
  const elapsed =
    (wallSeconds(now, resetZone(reset)) - parseTime(reset.time) + DAY) % DAY
  return DAY - elapsed
}

export function shortTime(h, m) {
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "AM" : "PM"}`
}
