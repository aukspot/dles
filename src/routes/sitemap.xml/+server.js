import dlePages from "$lib/data/dle_pages.json"
import { CATEGORY_PAGES } from "$lib/js/categoryPages"
import { BLOG_ENABLED, blogPosts } from "$lib/js/blog"

export const prerender = true
export const trailingSlash = "never"

const ORIGIN = "https://dles.aukspot.com"

const STATIC_PATHS = [
  "/",
  "/about/",
  "/all-dles/",
  "/categories/",
  "/archived/",
  "/changelog/",
  "/polls/",
  "/privacy/",
]

function paths() {
  return [
    ...STATIC_PATHS,
    ...(BLOG_ENABLED && blogPosts.length ? ["/blog/"] : []),
    ...Object.keys(CATEGORY_PAGES).map((slug) => `/categories/${slug}/`),
    ...dlePages.dles
      .filter((dle) => dle.status !== "removed")
      .map((dle) => `/games/${dle.slug}/`),
  ]
}

export function GET() {
  const urls = paths()
    .map((path) => `  <url><loc>${ORIGIN}${encodeURI(path)}</loc></url>`)
    .join("\n")
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  })
}
