import type { MetadataRoute } from 'next'
import { blogPosts } from '@/lib/blog/posts'

const BASE_URL = 'https://etagia-academie.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const publicRoutes = [
    '/', '/landing', '/blog', '/guide', '/market', '/cours',
    '/tutor', '/catalogue-ia', '/formation-ia-enseignants-senegal',
    '/revision-eleves-etudiants', '/outils-ia-formateurs',
  ]

  return [
    ...publicRoutes.map((path) => ({ url: BASE_URL + path })),
    ...blogPosts.map((post) => ({ url: BASE_URL + '/blog/' + post.slug })),
  ]
}
