// Проверка раскладки ФотоДата: node tools/measure-layout.mjs <url> <метка> <папка-для-кадров>
// Тестовые jpg с EXIF генерируются тут же; личные фото не используются.
import {createRequire} from 'module'; const require=createRequire('/opt/homebrew/lib/node_modules/playwright/');
const {chromium}=require('playwright'); import fs from 'fs'; import os from 'os'; import path from 'path';
const [url,tag,out]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fd-')); const N=9;
const exif=(s)=>{const t=Buffer.alloc(44+20);t.write('II',0);t.writeUInt16LE(42,2);t.writeUInt32LE(8,4);
 t.writeUInt16LE(1,8);t.writeUInt16LE(0x8769,10);t.writeUInt16LE(4,12);t.writeUInt32LE(1,14);t.writeUInt32LE(26,18);t.writeUInt32LE(0,22);
 t.writeUInt16LE(1,26);t.writeUInt16LE(0x9003,28);t.writeUInt16LE(2,30);t.writeUInt32LE(20,32);t.writeUInt32LE(44,36);t.writeUInt32LE(0,40);t.write(s+'\0',44,'latin1');
 const body=Buffer.concat([Buffer.from('Exif\0\0','latin1'),t]);const h=Buffer.alloc(4);h.writeUInt16BE(0xFFE1,0);h.writeUInt16BE(body.length+2,2);return Buffer.concat([h,body])};
const b=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output']}); const res={};
for(const [w,h] of [[1512,860],[390,844]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('dialog',d=>d.accept());
 await p.goto(url); await p.waitForTimeout(600);
 const files=[];
 for(let i=0;i<N;i++){const d=await p.evaluate((i)=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');x.fillStyle=`hsl(${i*40},60%,50%)`;x.fillRect(0,0,640,480);x.fillStyle='#fff';x.font='90px sans-serif';x.fillText('T'+i,230,270);return c.toDataURL('image/jpeg',.8).split(',')[1]},i);
  const j=Buffer.from(d,'base64'); const f=path.join(tmp,`t${i}.jpg`); fs.writeFileSync(f,Buffer.concat([j.subarray(0,2),exif(`2020:01:0${i+1} 10:00:00`),j.subarray(2)])); files.push(f);}
 const m=()=>p.evaluate(()=>{const vw=innerWidth,vh=innerHeight;const vis=r=>Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
  const imgs=[...document.querySelectorAll('.card img')].reduce((s,e)=>s+vis(e.getBoundingClientRect()),0);
  const g=document.querySelector('#gallery').getBoundingClientRect();const cs=getComputedStyle(document.querySelector('#gallery'));
  const first=document.querySelector('.card img')?.getBoundingClientRect();
  const sd=document.querySelector('#side,.side');const date=document.querySelector('#date').getBoundingClientRect(),ap=document.querySelector('#apply').getBoundingClientRect();
  const sv=document.querySelector('#save'),dl=document.querySelector('#download');const st=e=>{const c=getComputedStyle(e);return {disabled:e.disabled,opacity:c.opacity,bg:c.backgroundColor,filter:c.filter,w:Math.round(e.getBoundingClientRect().width),text:e.textContent.trim().slice(0,30)}};
  return {imgShare:+(imgs/(vw*vh)).toFixed(3),tileW:first&&Math.round(first.width),galleryW:Math.round(g.width),sideVisible:getComputedStyle(document.querySelector('.side')).display!=='none',
   dateTop:Math.round(date.top),dateBottom:Math.round(date.bottom),applyBottom:Math.round(ap.bottom),vh,scrollY:Math.round(scrollY),save:st(sv),download:st(dl)}});
 await p.setInputFiles('#mediaPick',files); await p.waitForTimeout(1500);
 const loaded=await m(); await p.screenshot({path:`${out}/${tag}-${w}-zagruzheno.png`});
 await p.click('#all'); await p.waitForTimeout(300); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(200);
 const selected=await m(); await p.screenshot({path:`${out}/${tag}-${w}-vybrano.png`});
 await p.fill('#date','2001-02-03T04:05'); await p.click('#apply'); await p.waitForTimeout(800);
 const status=await p.evaluate(()=>document.querySelector('#status').textContent);
 let exifOk=null,dlName=null;
 try{ const [dw]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.evaluate(()=>document.querySelector('#download').click())]);
  dlName=dw.suggestedFilename(); const fp=path.join(tmp,'dl-'+dlName); await dw.saveAs(fp); const buf=fs.readFileSync(fp).toString('latin1');
  exifOk={new:buf.includes('2001:02:03 04:05'),old:/2020:01:0\d 10:00/.test(buf)};
 }catch(e){exifOk='ERR '+String(e).slice(0,120)}
 await p.screenshot({path:`${out}/${tag}-${w}-posle-primenit.png`});
 res[w]={cards:await p.locator('.card').count(),loaded,selected,status,dlName,exifOk,errs}; await ctx.close();
}
console.log(JSON.stringify(res,null,1)); await b.close(); fs.rmSync(tmp,{recursive:true,force:true});
