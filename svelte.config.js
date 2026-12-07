import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Mode SPA: semua route dilayani lewat index.html (ssr = false di +layout.ts)
    adapter: adapter({
      pages: 'build',
      assets: 'build',
      fallback: 'index.html'
    }),
    alias: {
      $features: 'src/lib/features',
      $shared: 'src/lib/shared'
    }
  }
};

export default config;
