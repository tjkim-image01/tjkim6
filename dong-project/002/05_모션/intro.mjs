import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const insa=false;
if(insa)process.argv.splice(2,1);
const voice=insa?'02_음성/insa.wav':'02_음성/narration.wav', rate=30, total=1800;
const buf=execFileSync('ffmpeg',['-v','error','-i',voice,'-af','highpass=f=120,lowpass=f=1900','-ar','12000','-ac','1','-f','f32le','-'],{maxBuffer:8000000});
const samples=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
const db=Array.from({length:total},(_,n)=>{
 let e=0;for(let i=n*400;i<n*400+400;i++)e+=(samples[i]||0)**2;
 return 10*Math.log10(e/400+1e-10);
});
let prev=0;
const jaw=db.map((v,i)=>{
 const avg=(db[i-1]||v)*.21+v*.53+(db[i+1]||v)*.26;
 const peak=Math.max(...db.slice(Math.max(i-6,0),i+7));
 const out=v< -42 ? 0: Math.min(1,Math.max(0,(avg-Math.max(-36,peak-15))/14));
 prev=prev*.30+out*.70;
 return prev<.13?0:prev;
});
writeFileSync(insa?'02_음성/insa-jaw.json':'02_음성/본편/intro-jaw.json',JSON.stringify(jaw.map(x=>+x.toFixed(3))));
console.log(jaw.slice(0,100).map(x=>' .-=+#@'[Math.round(6*x)]).join(''));
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||process.env.HOME+'/.npm/_npx/9833c18b2d85bc59/node_modules/playwright');
const browser=await pw.chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const out=insa?'07_완성/수집의-마음-002-인사동.mp4':'07_완성/수집의-마음-002-도입부.mp4';
try{
 const page=await browser.newPage();page.on('pageerror',console.error);page.on('console',m=>console.log(m.text()));
 await page.goto(new URL(insa?'film.html?insa':'intro.html',import.meta.url).href);
 await page.evaluate(async j=>{window.jaw=j;await introReady},jaw);
 async function frame(n){return Buffer.from(await page.evaluate(n=>render(n),n),'base64')}
 if(process.argv[2]==='movie'){
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-i','07_완성/수집의-마음-002.mp4','-map','0:v','-map','1:a','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','18','-c:a','copy','-movflags','+faststart','-t','60',out],{stdio:['pipe','inherit','inherit']});
  const done=once(ff,'close');
  for(let n=0;n<total;n++){
   if(!ff.stdin.write(await frame(n)))await once(ff.stdin,'drain');
   if(n%150===0) console.log(n,new Date().toISOString());
  }
  ff.stdin.end();if((await done)[0])throw Error('Encoding failed');
 }else{
 const list=process.argv.length>2?process.argv.slice(2).map(Number):[2,7.8,12.2,16.4,19.1,23.9,28.4,34.9,37.9,41.7,47,50.8,57.2];
 for(const [i,t] of list.entries())writeFileSync((process.argv.length>2?'06_검수/본편/intro-':insa?'04_장면/insa-':'04_장면/shot-')+String(i+1).padStart(2,'0')+'.jpg',await frame(Math.round(t*30)));
 }
}finally{await browser.close()}
