// Счётчик ФотоДаты (п.30) на деле: за путь «загрузил → применил → скачал» уходят только два события, без данных файлов;
// CSP не блокирует свой /pulse/script.js и не пускает чужое. Аргумент: порт.
import { createRequire } from 'module';import fs from 'fs';import os from 'os';import path from 'path';
const require=createRequire('/opt/homebrew/lib/node_modules/playwright/');const { chromium }=require('playwright');
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output']});const bad=[];const ok=(n,c,x='')=>{console.log(c?'ДА ':'НЕТ',n,x);if(!c)bad.push(n)};
const ctx=await b.newContext({viewport:{width:1512,height:860},acceptDownloads:true});const p=await ctx.newPage();const cspErr=[];
p.on('console',m=>{if(/Content Security Policy/i.test(m.text()))cspErr.push(m.text().slice(0,160))});
// счётчик приходит как на бою — отложенным /pulse/script.js (addInitScript прятал дефект: umami был раньше, чем на бою)
// задержка 500 мс — как сеть на бою: скрипт приходит позже, чем страница шлёт первое событие
await p.route('**/pulse/script.js',async r=>{await new Promise(s=>setTimeout(s,500));return r.fulfill({contentType:'application/javascript',body:'window.__sobytiya=window.__sobytiya||[];window.umami={track:(n,d)=>window.__sobytiya.push([n,d])};'})});
const req=[];p.on('request',r=>req.push(r.url()));
await p.goto(`http://127.0.0.1:${process.argv[2]}/PhotoDate.html`);await p.waitForTimeout(1000);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pds-'));const files=[];
for(let i=0;i<2;i++){const d=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=64;c.height=48;c.getContext('2d').fillRect(0,0,64,48);return c.toDataURL('image/jpeg',.8).split(',')[1]});const f=path.join(tmp,`sekret-imya-${i}.jpg`);fs.writeFileSync(f,Buffer.from(d,'base64'));files.push(f);}
await p.setInputFiles('#mediaPick',files);await p.waitForTimeout(1000);await p.click('#all');await p.fill('#date','2001-02-03T04:05');await p.click('#apply');await p.waitForTimeout(600);
p.on('dialog',d=>d.accept());const dl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);await p.evaluate(()=>document.querySelector('#download').click());await dl;await p.waitForTimeout(1500);
const ev=await p.evaluate(()=>window.__sobytiya||[]);const names=ev.map(e=>e[0]);const blob=JSON.stringify(ev);
ok('открытие экрана ушло',names.some(n=>/photodata:screen$/.test(n)),JSON.stringify(names));
ok('«дата записана» ушло',names.some(n=>/photodata:data-zapisana$/.test(n)));
ok('других событий нет',names.every(n=>/photodata:(screen|data-zapisana)$/.test(n)));
ok('метка test: (локальный прогон)',names.every(n=>n.startsWith('test:')));
ok('в событиях нет имён и дат файлов',!/sekret|jpg|2001|2020/i.test(blob),blob);
ok('свой /pulse/script.js запрошен, CSP его не блокирует',req.some(u=>/\/pulse\/script\.js$/.test(u))&&!cspErr.some(t=>/pulse/.test(t)),cspErr.join(' | '));
ok('запросов на чужие хосты нет',req.every(u=>u.startsWith(`http://127.0.0.1:${process.argv[2]}/`)||u.startsWith('blob:')||u.startsWith('data:')),req.filter(u=>!u.startsWith('http://127.0.0.1')).join(' '));
fs.rmSync(tmp,{recursive:true});await b.close();if(bad.length){console.error('КРАСНЫЙ:',bad.join('; '));process.exit(1)}
