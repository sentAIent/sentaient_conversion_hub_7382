import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://financeapp.com';
  
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard/', '/api/', '/admin/'],
      },
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot'],
        allow: ['/', '/trust', '/llms.txt', '/privacy', '/terms'],
        disallow: ['/dashboard/', '/api/', '/admin/', '/accounting-pro', '/vdr'],
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
