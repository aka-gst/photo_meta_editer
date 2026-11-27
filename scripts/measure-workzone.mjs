import {createRequire} from 'module'; const require=createRequire('/opt/homebrew/lib/node_modules/playwright/');
const {chromium}=require('playwright'); import fs from 'fs';
const url=process.argv[2], tag=process.argv[3], out=process.argv[4];
const dir='/Users/gst/dev/trash/foto'; 
const b=await chromium.launch({headless:true,args:['--mute-audio']});
const res={};
for(const [w,h] of [[1512,860],[390,844]]){
 const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(url); await p.waitForTimeout(800);
 // make test images
 const files=[];
 for(let i=0;i<4;i++){const d=await p.evaluate((i)=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');x.fillStyle=`hsl(${i*80},60%,50%)`;x.fillRect(0,0,640,480);x.fillStyle='#fff';x.font='80px sans-serif';x.fillText('T'+i,200,260);return c.toDataURL('image/png').split(',')[1]},i);const f=`${dir}/t${i}.png`;fs.writeFileSync(f,Buffer.from(d,'base64'));files.push(f);}
 const rect=async()=>p.evaluate(()=>{const vw=innerWidth,vh=innerHeight;const r=document.querySelector('.layout').getBoundingClientRect();const ix=Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0)),iy=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));
  const e=document.querySelector('.editor').getBoundingClientRect();const ex=Math.max(0,Math.min(e.right,vw)-Math.max(e.left,0)),ey=Math.max(0,Math.min(e.bottom,vh)-Math.max(e.top,0));const g=document.querySelector('#gallery').getBoundingClientRect();const gx=Math.max(0,Math.min(g.right,vw)-Math.max(g.left,0)),gy=Math.max(0,Math.min(g.bottom,vh)-Math.max(g.top,0));
  const words=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0||true).length;
  return {workShare:+(ix*iy/(vw*vh)).toFixed(3),workPlusEditor:+((ix*iy+ex*ey)/(vw*vh)).toFixed(3),galleryShare:+(gx*gy/(vw*vh)).toFixed(3),layoutTop:Math.round(r.top),layoutH:Math.round(r.height)}});
 const empty=await rect();
 await p.setInputFiles('#mediaPick',files); await p.waitForTimeout(1500);
 const loaded=await rect();
 await p.screenshot({path:`${out}-${tag}-${w}.png`});
 const cards=await p.locator('.card').count();
 // select all, set date, apply
 await p.click('#all'); await p.waitForTimeout(300);
 await p.fill('#date','2001-02-03T04:05'); 
 const dis=await p.evaluate(()=>document.querySelector('#apply').disabled);
 await p.click('#apply'); await p.waitForTimeout(800);
 const status=await p.evaluate(()=>document.querySelector('#status').textContent);
 const txt=await p.evaluate(()=>document.body.innerText);
 const dateShown=/2001/.test(txt);
 res[w]={empty,loaded,cards,applyDisabledBeforeClick:dis,status,dateShown,errs};
 await ctx.close();
}
console.log(JSON.stringify(res,null,1)); await b.close();
