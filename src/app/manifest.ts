import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sachet News – सचेत न्यूज़',
    short_name: 'Sachet News',
    description: 'देश-दुनिया की ताज़ा हिंदी ख़बरें और ब्रेकिंग न्यूज़।',
    lang: 'hi-IN',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f5f7',
    theme_color: '#0b2559',
    icons: [
      { src: '/logo.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
