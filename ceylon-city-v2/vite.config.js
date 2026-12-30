import { defineConfig } from 'vite';

// Preview hosts are sandboxed *.e2b.app origins; allow them explicitly so the
// live preview can load. Production builds do not depend on this setting.
export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 5173, strictPort: true, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true, allowedHosts: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200, sourcemap: false },
});
