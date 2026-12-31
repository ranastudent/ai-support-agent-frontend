import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';

// Serves the API under this site's own address, as Render does for the live site.
const proxy = { '/api': 'http://localhost:4000' };

export default defineConfig({
  plugins: [react(), themeFirst(), serviceWorker()],
  // The dashboard, the chat that other websites show in a frame, the order form for customers
  // of Telegram and Messenger, and the demo shop.
  build: { rolldownOptions: { input: ['index.html', 'widget.html', 'order.html', 'shop.html'] } },
  server: { proxy },
  preview: { proxy },
  test: { environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
});

/** Puts the choice of the theme into each page, so that it runs before the first paint. */
function themeFirst(): Plugin {
  let script = '';
  return {
    name: 'theme-first',
    async buildStart() {
      script = await this.fs.readFile('src/theme/boot.js', { encoding: 'utf8' });
    },
    transformIndexHtml: () => [{ tag: 'script', children: script, injectTo: 'head' }],
  };
}

/** Gives the service worker the names of all files that the dashboard needs. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    async generateBundle(_options, bundle) {
      const files = new Set(['/', '/favicon.svg', '/manifest.webmanifest', '/icons/app-192.png']);
      const add = (name: string) => {
        const file = bundle[name];
        if (files.has(`/${name}`) || file?.type !== 'chunk') return;
        files.add(`/${name}`);
        file.imports.forEach(add);
        const { importedCss, importedAssets } = file.viteMetadata ?? {};
        for (const other of [...(importedCss ?? []), ...(importedAssets ?? [])]) {
          files.add(`/${other}`);
        }
      };
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk' && file.isEntry && file.name === 'index') add(file.fileName);
        if (file.fileName.endsWith('.woff2')) files.add(`/${file.fileName}`);
      }
      const worker = await this.fs.readFile('src/pwa/sw.js', { encoding: 'utf8' });
      const source = worker.replace('self.__FILES__', JSON.stringify([...files]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
