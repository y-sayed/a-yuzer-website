// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://imayuzer.com',

  adapter: cloudflare({
    // Optimise images once, at build time, instead of on every request.
    imageService: 'compile',
  }),

  // Fonts are downloaded at build time and served from our own domain,
  // so visitors' browsers never contact Google.
  fonts: [
    // Body text
    {
      provider: fontProviders.google(),
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-atkinson',
      weights: ['400', '700'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    // Heading candidates: switch between them in src/styles/tokens.css
    {
      provider: fontProviders.google(),
      name: 'Caveat',
      cssVariable: '--font-caveat',
      weights: ['600', '700'],
      styles: ['normal'],
      fallbacks: ['cursive'],
    },
    {
      provider: fontProviders.google(),
      name: 'Patrick Hand',
      cssVariable: '--font-patrick-hand',
      styles: ['normal'],
      fallbacks: ['cursive'],
    },
    {
      provider: fontProviders.google(),
      name: 'Kalam',
      cssVariable: '--font-kalam',
      weights: ['400', '700'],
      styles: ['normal'],
      fallbacks: ['cursive'],
    },
    {
      provider: fontProviders.google(),
      name: 'Shantell Sans',
      cssVariable: '--font-shantell',
      weights: ['500', '700'],
      styles: ['normal'],
      fallbacks: ['cursive'],
    },
  ],
});
