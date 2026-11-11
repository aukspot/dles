export const SITE_LINKS = {
  aukspot: "https://aukspot.com",
  discord: "https://discord.gg/UQzeTqG3Mx",
  suggest: "https://tally.so/r/mOKOea",
  bug: "https://tally.so/r/wQpPpY",
  feedback: "https://tally.so/r/Gx6kXZ",
  kofi: "https://ko-fi.com/aukspot",
  github: "https://github.com/aukspot/dles",
}

export function formatDate(isoDate, { year = true } = {}) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  })
}
