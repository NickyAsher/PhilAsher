import { defineConfig } from 'vite';

// Served from the root of www.philasher.co.uk (GitHub Pages + CNAME).
export default defineConfig({
  base: '/',
  server: { port: 5173, host: '127.0.0.1' },
});
