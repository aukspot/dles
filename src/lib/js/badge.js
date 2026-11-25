const SITE = "https://dles.aukspot.com"

export const BADGES = [
  {
    id: "save",
    path: "/badges/save-it-on-the-dles.svg",
    alt: "Save it on The Dles",
    width: 112,
    height: 36,
  },
  {
    id: "favorites",
    path: "/badges/add-to-your-favorites.svg",
    alt: "Add to your Favorites on The Dles",
    width: 110,
    height: 36,
  },
]

export function badgeUrl(slug) {
  return `${SITE}/games/${slug}/`
}

export function badgeHtml(slug, badge = BADGES[0]) {
  return `<a href="${badgeUrl(slug)}"><img src="${SITE}${badge.path}" alt="${badge.alt}" width="${badge.width}" height="${badge.height}" style="border:0;vertical-align:middle"></a>`
}
