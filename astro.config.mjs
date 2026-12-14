import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Update this to your production URL (also used for canonical, sitemap, OG).
  // Can be overridden with the SITE env var: SITE=https://example.com npm run build
  site: process.env.SITE || 'https://nu-exam-routine.perfect-prompt.app',

  output: 'static',
  trailingSlash: 'always',

  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en',
          bn: 'bn',
        },
      },
      // Filter out internal/draft pages if any are added later.
      filter: (page) => !page.includes('/draft/'),
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  build: {
    // Generate clean /path/index.html URLs.
    format: 'directory',
  },

  // Prefetch links on hover for snappy navigation.
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
});
