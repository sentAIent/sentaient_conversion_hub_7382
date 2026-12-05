export const dynamic = 'force-static';
import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://sentaient.com'

  return [
    {
      url: `${baseUrl}`,
      lastModified: "2026-09-10",
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/helu/tos`,
      lastModified: "2026-09-10",
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/helu/privacy`,
      lastModified: "2026-09-10",
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ]
}
