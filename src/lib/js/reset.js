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

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]

const SCHEDULES = {
  weekdays: { days: [1, 2, 3, 4, 5], label: "Weekdays only" },
}

export const puzzleDays = (schedule) => SCHEDULES[schedule]?.days ?? null

export const scheduleLabel = (schedule) => SCHEDULES[schedule]?.label ?? null

function weekdayAt(ms, timeZone) {
  if (!timeZone) return new Date(ms).getDay()
  const name = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" })
    .format(new Date(ms))
    .toLowerCase()
  return WEEKDAYS.indexOf(name)
}

function secondsToNextBoundary(reset, now) {
  const elapsed =
    (wallSeconds(now, resetZone(reset)) - parseTime(reset.time) + DAY) % DAY
  return DAY - elapsed
}

export function secondsToReset(reset, now = Date.now(), schedule = null) {
  let seconds = secondsToNextBoundary(reset, now)
  const indexes = puzzleDays(schedule)
  if (!indexes) return seconds
  const zone = resetZone(reset)
  for (let i = 0; i < 7; i++) {
    const at = now + seconds * 1000
    if (indexes.includes(weekdayAt(at, zone))) break
    seconds += secondsToNextBoundary(reset, at)
  }
  return seconds
}

export function shortTime(h, m) {
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "AM" : "PM"}`
}

export const userTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone

export function timeZones() {
  const own = userTimeZone()
  const all = Intl.supportedValuesOf?.("timeZone") ?? []
  return [...new Set([own, "UTC", ...all])].sort()
}

export const DEFAULT_RESET = { time: "00:00", timezone: "Local" }
