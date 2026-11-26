// 将 lib/bi/worker.ts 及 Arquero 打包为静态 Worker：public/workers/bi-worker.js。
// 独立打包可避开 Next/Turbopack 对 Worker 入口的差异，并让 Arquero 不进入主包。
import path from 'node:path';
import { build } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

await build({
  entryPoints: [path.join(ROOT, 'lib/bi/worker.ts')],
  outfile: path.join(ROOT, 'public/workers/bi-worker.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  sourcemap: false,
  alias: { '@': ROOT },
  define: { 'process.env.NEXT_PUBLIC_BASE_PATH': JSON.stringify(basePath) },
  logLevel: 'warning',
});

console.log('worker built: public/workers/bi-worker.js');
