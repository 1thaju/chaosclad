import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Frame sequences are many small files — raise the inline/asset
    // limits handling so Vite doesn't try to base64-inline them and
    // keep chunked output predictable for CDN caching.
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        // Group all frame webp files into their own hashed folder so
        // they can be cached aggressively (they never change) while
        // the app shell (JS/CSS) can be cache-busted independently.
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.webp')) {
            return 'assets/frames/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
