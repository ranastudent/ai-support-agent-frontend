import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Serves the API under this site's own address, as Render does for the live site.
const proxy = { '/api': 'http://localhost:4000' };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  test: { environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
});
