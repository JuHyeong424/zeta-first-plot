import { build } from 'esbuild';
import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await build({ entryPoints: ['src/main.ts'], bundle: true, target: 'chrome116', charset: 'utf8', loader: { '.css': 'text' }, outfile: 'dist/content.js' });
await copyFile('manifest.json', 'dist/manifest.json');
await cp('icons', 'dist/icons', { recursive: true, filter: (path) => !path.endsWith('.svg') });
