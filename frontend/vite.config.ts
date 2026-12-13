/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:4000' } }, // lets the UI call /api without CORS fuss
  test: { environment: 'jsdom', globals: true, setupFiles: './src/setupTests.ts' },
});