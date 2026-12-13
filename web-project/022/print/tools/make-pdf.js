const launch=require('./pw.js');const fs=require('fs');
const dir='/Users/jatu/app/tjkim6/web-project/022/print/';
global.window={};eval(fs.readFileSync(dir+'manifest.js','utf8'));const L=window.TJ022_DIELINES;
const inl=(file,i)=>fs.readFileSync(dir+file,'utf8').replace(/<\?xml[^>]*>/,'').replace(/width="(\d+)mm" height="(\d+)mm"/,'width="100%" height="100%"').replace(/id="([^"]+)"/g,(m,a)=>`id="f${i}-${a}"`).replace(/url\(#([^)]+)\)/g,(m,a)=>`url(#f${i}-${a})`).replace(/href="#([^"]+)"/g,(m,a)=>`href="#f${i}-${a}"`);
const css=L.map((d,i)=>`@page p${i}{size:${d.W}mm ${d.H}mm;margin:0} .p${i}{page:p${i};width:${d.W}mm;height:${d.H}mm}`).join('\n');
const html=`<!doctype html><html><head><meta charset=utf-8><style>html,body{margin:0;padding:0} section{break-after:page;overflow:hidden} section:last-child{break-after:auto} svg{display:block;width:100%;height:100%}
${css}</style></head><body>${L.map((d,i)=>`<section class="p${i}">${inl(d.file,i)}</section>`).join('')}</body></html>`;
fs.writeFileSync(dir+'_pdf.html',html);
(async()=>{const b=await launch();const p=await b.newPage();
await p.goto('file://'+dir+'_pdf.html');await p.waitForLoadState('load');
await p.pdf({path:dir+'022-dielines.pdf',preferCSSPageSize:true,printBackground:true});
await b.close();fs.unlinkSync(dir+'_pdf.html');
const buf=fs.readFileSync(dir+'022-dielines.pdf','latin1');
console.log('pages',(buf.match(/\/Type\s*\/Page[^s]/g)||[]).length);
const boxes=[...buf.matchAll(/\/MediaBox\s*\[([^\]]+)\]/g)].map(m=>m[1].trim().split(/\s+/).map(Number)).map(a=>[(a[2]/72*25.4).toFixed(1),(a[3]/72*25.4).toFixed(1)]);
console.log(boxes.map(b=>b.join('x')).join(' | '));console.log(L.map(d=>d.W+'x'+d.H).join(' | '));
})();
