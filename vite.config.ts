import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Serves the API under this site's own address, as Render does for the live site.
const proxy = { '/api': 'http://localhost:4000' };

export default defineConfig({
  plugins: [react()],
  // The dashboard, the chat that other websites show in a frame, and the demo shop.
  build: { rolldownOptions: { input: ['index.html', 'widget.html', 'shop.html'] } },
  server: { proxy },
  preview: { proxy },
  test: { environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
});
