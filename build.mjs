import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await build({ entryPoints: ['src/main.ts'], bundle: true, target: 'chrome116', charset: 'utf8', loader: { '.css': 'text' }, outfile: 'dist/content.js' });
await copyFile('manifest.json', 'dist/manifest.json');
// 폴더 없이 파일만 두면 받는 사람이 폴더를 잘못 고를 일이 없다.
for (const size of [16, 32, 48, 128]) await copyFile(`icons/${size}.png`, `dist/icon-${size}.png`);
