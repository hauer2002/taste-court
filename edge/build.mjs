import {mkdir,readFile,writeFile} from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/server/', root);
await mkdir(dist,{recursive:true});
const page = (await readFile(new URL('index.html',root),'utf8'))
  .replace('应用不留存账号、短评或判词','程序不建档，托管服务可能保留常规运行日志');
await writeFile(new URL('index.js',dist),await readFile(new URL('worker.mjs',import.meta.url)));
await writeFile(new URL('engine.mjs',dist),await readFile(new URL('engine.mjs',root)));
await writeFile(new URL('page.mjs',dist),'export const html='+JSON.stringify(page)+';\n');
await writeFile(new URL('package.json',dist),'{"type":"module"}\n');
