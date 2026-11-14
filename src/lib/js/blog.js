// Blog posts, newest first: { slug, title, date: "YYYY-MM-DD" }.
// Empty until the blog launches; the menu's "Latest on the blog" card and
// the /blog list appear on their own once there's a post here.
// Every link to the blog is hidden while this is false
export const BLOG_ENABLED = false

export const blogPosts = []

export const latestBlogPost = blogPosts[0] ?? null
