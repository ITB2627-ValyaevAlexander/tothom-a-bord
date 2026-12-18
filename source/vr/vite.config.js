import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// `npm run dev` -> servidor HTTPS a la xarxa local (necessari per a WebXR a les ulleres)
export default defineConfig(({ command }) => ({
  base: './',
  plugins: command === 'serve' && process.env.NO_SSL !== '1' ? [basicSsl()] : [],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: { target: 'es2022', outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
}));
