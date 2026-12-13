const {launch}=require('./pw.js');const fs=require('fs');
const [w,h,dir,fps]=[+process.argv[2],+process.argv[3],process.argv[4],30];
fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await launch();const p=await b.newPage({viewport:{width:w,height:h}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+__dirname+`/video/promo.html?w=${w}&h=${h}`);
await p.waitForFunction('window.__ready',null,{timeout:120000});
const dur=await p.evaluate('DUR');const N=Math.round(dur*fps);
for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/fps);await p.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});if(i%300===0)console.log(dir,i,'/',N);}
console.log('done',dir,N,'errors',errs);await b.close();})();
