import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root=path.resolve(import.meta.dirname,'..');
const sourceHtml=fs.readFileSync(path.join(root,'src/standalone/index.html'),'utf8');
const scriptDir=path.join(root,'src/standalone/scripts');
const applicationCode=fs.readdirSync(scriptDir)
  .filter(name=>name.endsWith('.js'))
  .map(name=>fs.readFileSync(path.join(scriptDir,name),'utf8'))
  .join('\n');

// 27.11: счётчик своего сайта разрешён Сергеем («Да, включай»). Сторож — смысл, а не строка:
// ни одного стороннего адреса в CSP и тегах, отправка только 'self', события — без данных.
const csp=(sourceHtml.match(/Content-Security-Policy" content="([^"]*)"/)||[])[1]||'';
const dir=Object.fromEntries(csp.split(';').map(d=>d.trim().split(/\s+/)).filter(a=>a[0]).map(([k,...v])=>[k,v]));
test('CSP: ни одного стороннего адреса, сеть только на свой сайт',()=>{
  assert.ok(csp,'нет CSP');
  const allowed=new Set(["'none'","'self'","'unsafe-inline'",'blob:','data:']);
  for(const [k,v] of Object.entries(dir))for(const src of v)assert.ok(allowed.has(src),`${k}: сторонний источник ${src}`);
  assert.deepEqual(dir['default-src'],["'none'"]);
  assert.deepEqual(dir['connect-src'],["'self'"]);
  assert.deepEqual(dir['script-src'],["'unsafe-inline'","'self'"]);
  assert.deepEqual(dir['form-action'],["'none'"]);
});
test('внешний скрипт только один — счётчик своего сайта',()=>{
  const srcs=[...sourceHtml.matchAll(/<script[^>]*\ssrc="([^"]*)"/g)].map(m=>m[1]);
  assert.deepEqual(srcs,['/pulse/script.js']);
  assert.doesNotMatch(sourceHtml,/(src|href)="\/\//,'адрес без схемы на чужой хост');
});
test('события счётчика — без данных: каждый вызов pulse.* с одним строковым именем',()=>{
  const calls=[...applicationCode.matchAll(/pulse\.(track|screen|start|defeat|victory)\(([^)]*)\)/g)];
  assert.ok(calls.length>=2,'нет событий');
  for(const c of calls)assert.match(c[2].trim(),/^'[a-z-]+'$/,`с данными: ${c[0]}`);
});

test('contains no application API that can upload media',()=>{
  for(const forbidden of [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\s*\(/,
    /\bsendBeacon\s*\(/,
  ])assert.doesNotMatch(applicationCode,forbidden);
});

test('states the local-only behavior in the visible interface',()=>{
  assert.match(sourceHtml,/не покидают ваше устройство/);
  assert.match(sourceHtml,/Обработка только на устройстве/);
});
