import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { UNVERIFIED_CALCULATOR_SLUGS } from './src/data/calculators.ts';

const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://stroyraschet-8fu.pages.dev').replace(/\/$/, '');

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  server: {
    host: true,
    port: 4321
  },
  // В dev-режиме 'ignore' позволяет отдавать нашу кастомную страницу 404.astro на любые неверные URL без слеша (например, /lollllas),
  // а при сборке (build / preview) всегда используется 'always' для строгого соответствия Nginx-стандарту чистых URL со слешем
  trailingSlash: process.argv.includes('dev') ? 'ignore' : 'always',
  devToolbar: {
    enabled: false
  },
  build: {
    format: 'directory'
  },
  vite: {
    plugins: [
      {
        name: 'dev-trailing-slash-redirect',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url || '';
            const [pathname, search] = url.split('?');
            // If path does not end with / and is not a static asset/internal Vite endpoint
            if (
              pathname &&
              !pathname.endsWith('/') &&
              !pathname.includes('.') &&
              !pathname.startsWith('/@') &&
              !pathname.startsWith('/node_modules')
            ) {
              res.writeHead(302, { Location: pathname + '/' + (search ? '?' + search : '') });
              res.end();
              return;
            }
            next();
          });
        }
      }
    ],
    optimizeDeps: {
      include: [
        'three',
        'three/addons/postprocessing/EffectComposer.js',
        'three/addons/postprocessing/RenderPass.js',
        'three/addons/postprocessing/UnrealBloomPass.js',
        'three/addons/postprocessing/OutputPass.js',
        'three/addons/geometries/RoundedBoxGeometry.js',
        'three/addons/environments/RoomEnvironment.js',
        'preact',
        'preact/hooks'
      ]
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) {
              return 'vendor-three';
            }
          }
        }
      }
    }
  },
  integrations: [
    tailwind({
      applyBaseStyles: false
    }),
    preact(),
    sitemap({
      filter: (page) => {
        // Exclude unverified pages, admin panel, preview color params, or error pages
        if (page.includes('/404') || page.includes('/admin') || page.includes('?')) return false;
        if (UNVERIFIED_CALCULATOR_SLUGS.some((slug) => page.includes(slug))) return false;
        return true;
      },
      serialize: (item) => {
        // Ensure canonical trailing slash
        if (!item.url.endsWith('/')) {
          item.url = `${item.url}/`;
        }
        item.changefreq = 'weekly';
        item.priority = item.url === `${SITE_URL}/` ? 1.0 : 0.8;
        return item;
      }
    })
  ]
});
