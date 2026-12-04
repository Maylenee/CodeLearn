import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// `edgeone pages dev` menjalankan fungsi + agent lokal (log: http://localhost:8088).
// Kalau Vite dijalankan terpisah (`npm run dev`), semua route backend di-proxy ke sana
// supaya tidak kena CORS. Ubah lewat env: EDGEONE_URL=http://127.0.0.1:xxxx
const BACKEND = process.env.EDGEONE_URL || 'http://127.0.0.1:8088';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // EdgeOne bisa menentukan port frontend lewat env PORT (mis. 6699).
    port: Number(process.env.PORT) || 5173,
    proxy: Object.fromEntries(
      ['/api', '/chat', '/quiz', '/code-runner'].map((p) => [p, BACKEND])
    ),
  },
  build: { outDir: 'dist' },
});
