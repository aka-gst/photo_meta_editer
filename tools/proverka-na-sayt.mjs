// «На главную» (п.29б) — три исхода, как sayt.mjs СНОС: без файлов — уход сразу; с файлами первое касание —
// вопрос с ценой и адрес удержан; второе — ушли. Сайт подменён заглушкой. Аргументы: порт, [ширина].
import { createRequire } from 'module';import fs from 'fs';import os from 'os';import path from 'path';
const require=createRequire('/opt/homebrew/lib/node_modules/playwright/');const { chromium }=require('playwright');
const [port,W='1512']=process.argv.slice(2);const w=+W,h=w<600?844:860;
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output']});const bad=[];
const ok=(n,c,x='')=>{console.log(c?'ДА ':'НЕТ',n,x);if(!c)bad.push(n)};
const page=async()=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();await p.route('https://aka-gst.ru/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<p>сайт</p>'}));await p.goto(`http://127.0.0.1:${port}/PhotoDate.html`);await p.waitForTimeout(800);return p};
const host=p=>p.evaluate(()=>location.host).catch(()=>'?');
// исход 1
let p=await page();const r=await p.locator('.home-link').boundingBox();
ok('кнопка видна, область ≥44×44',!!r&&r.width>=44&&r.height>=44,r&&`${Math.round(r.width)}×${Math.round(r.height)}`);
await p.click('.home-link');await p.waitForTimeout(800);ok('без файлов — уход сразу',(await host(p))==='aka-gst.ru',await host(p));await p.close();
// исходы 2 и 3
p=await page();const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pd-'));
const d=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=64;c.height=48;c.getContext('2d').fillRect(0,0,64,48);return c.toDataURL('image/jpeg',.8).split(',')[1]});
const f=path.join(tmp,'t0.jpg');fs.writeFileSync(f,Buffer.from(d,'base64'));await p.setInputFiles('#mediaPick',f);await p.waitForTimeout(800);
await p.click('.home-link');await p.waitForTimeout(400);const t1=await p.locator('.home-link').textContent();
ok('с файлом первое касание — вопрос с ценой, адрес удержан',/ПРОГРЕСС ПРОПАДЁТ/.test(t1)&&(await host(p)).startsWith('127.0.0.1'),`${t1} @${await host(p)}`);
await p.click('.home-link');await p.waitForTimeout(800);ok('второе касание — ушли',(await host(p))==='aka-gst.ru',await host(p));
fs.rmSync(tmp,{recursive:true});await b.close();if(bad.length){console.error('КРАСНЫЙ:',bad.join('; '));process.exit(1)}
