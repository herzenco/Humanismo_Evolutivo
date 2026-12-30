import { qaGateEnabled } from '@/lib/qa-gate'
import { siteOrigin } from '@/lib/site'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      ...(qaGateEnabled() ? { disallow: '/' } : { allow: '/', disallow: ['/admin/', '/auth/', '/portal/', '/api/'] }),
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  }
}
