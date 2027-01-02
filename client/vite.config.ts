import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

/** Phase 25: "type/id" of every picture in public/art, so the game never asks for one that does not exist. */
function artFiles(): string[] {
  const root = path.resolve(__dirname, 'public/art');
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .flatMap((dir) =>
      fs
        .readdirSync(path.join(root, dir.name))
        // The wide scenes are WebP, the rest PNG (artExt in shared/src/art.ts)
        .filter((file) => file.endsWith(dir.name === 'scenes' ? '.webp' : '.png'))
        .map((file) => `${dir.name}/${path.parse(file).name}`)
    );
}

export default defineConfig(({ command }) => ({
  // In dev the list is null: pictures added later show up without a restart
  define: { __ART_FILES__: JSON.stringify(command === 'build' ? artFiles() : null) },
  resolve: {
    alias: {
      '@tbd/shared': path.resolve(__dirname, '../shared/src/index.ts'),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
}));
