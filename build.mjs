// Empaqueta src/ → js/ (ESM minificado, three.js con tree-shaking).
// La web sigue siendo 100 % estática: nginx sirve index.html + js/ + styles/.
//   npm run build   → compila una vez
//   npm run dev     → recompila al guardar
import * as esbuild from 'esbuild';
import { rmSync } from 'node:fs';

const watch = process.argv.includes('--watch');
rmSync('js', { recursive: true, force: true });

const opts = {
  entryPoints: { main: 'src/main.js', service: 'src/service.js', 'sdf-worker': 'src/gl/sdf/worker.js', dev: 'src/dev.js' },
  outdir: 'js',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['es2022', 'safari15', 'chrome100', 'firefox100'],
  minify: !watch,
  sourcemap: watch ? 'inline' : false,
  chunkNames: 'chunks/[name]-[hash]',
  legalComments: 'none',
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(opts);
  await ctx.watch();
} else {
  await esbuild.build(opts);
}
