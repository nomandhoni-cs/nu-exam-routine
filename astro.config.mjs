import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Build a map of routine URL path -> lastUpdated for sitemap lastmod.
function loadRoutineLastmod() {
  const dir = join(process.cwd(), 'src/data/routines');
  const map = new Map();
  try {
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.json')) continue;
      const data = JSON.parse(readFileSync(join(dir, file), 'utf-8'));
      const base = `/routine/${data.program}/${data.year}/${data.session}/`;
      const lastmod = data.lastUpdated || undefined;
      map.set(base, lastmod);
      for (const dept of data.departments || []) {
        map.set(`${base}${dept.id}/`, lastmod);
      }
    }
  } catch {
    // ignore - sitemap will just omit lastmod
  }
  return map;
}
const routineLastmod = loadRoutineLastmod();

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
      serialize(item) {
        try {
          const path = new URL(item.url).pathname;
          const lastmod = routineLastmod.get(path);
          if (lastmod) {
            item.lastmod = new Date(lastmod + 'T00:00:00+06:00');
          } else if (path === '/') {
            // Home page: use the most recent routine update.
            const dates = [...routineLastmod.values()].filter(Boolean).sort().reverse();
            if (dates[0]) item.lastmod = new Date(dates[0] + 'T00:00:00+06:00');
          }
        } catch {
          // leave item unchanged
        }
        return item;
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
    server: {
      // Allow E2B preview hosts (and localhost) for dev/preview.
      allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'],
    },
    preview: {
      allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'],
    },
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
