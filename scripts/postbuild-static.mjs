// Next.js 16 静态导出把 RSC 预取负载写成
//   out/explore/__next.explore/__PAGE__.txt
// 而客户端请求的是
//   /explore/__next.explore.__PAGE__.txt
// 这里把目录形式的预取文件复制成点号文件名，避免静态托管下预取 404。
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'out');
if (!fs.existsSync(OUT)) {
  console.log('postbuild: out/ 不存在，跳过');
  process.exit(0);
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, acc);
    else if (name === '__PAGE__.txt') acc.push(p);
  }
  return acc;
}

let copied = 0;
for (const file of walk(OUT)) {
  const rel = path.relative(OUT, file).split(path.sep).join('/');
  const parts = rel.split('/');
  const pageIndex = parts.length - 1;
  const prefetchIndex = parts.findIndex((p) => p.startsWith('__next.'));
  if (prefetchIndex < 0 || prefetchIndex >= pageIndex) continue;
  const flattened = parts.slice(prefetchIndex, pageIndex).join('.');
  const targetRel = [...parts.slice(0, prefetchIndex), `${flattened}.__PAGE__.txt`].join('/');
  if (targetRel === rel) continue;
  const target = path.join(OUT, targetRel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(file, target);
  copied += 1;
}

for (const route of ['eligible', 'analysis']) {
  if (!fs.existsSync(path.join(OUT, route, `__next.${route}.__PAGE__.txt`))) {
    console.error(`postbuild: 关键 RSC 预取文件缺失（${route}）`);
    process.exit(1);
  }
}
console.log(`postbuild: 补齐 ${copied} 个 RSC 预取文件`);
