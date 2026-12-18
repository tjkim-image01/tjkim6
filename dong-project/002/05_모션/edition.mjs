import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const D=process.env.D,short=process.argv[2]==='short',stem=short?'short':'full',preview=process.argv[3]==='preview'
const folder='02_음성/본편/종대/'
const voice=folder+stem+'.wav'
const data=JSON.parse(readFileSync(folder+stem+'.json'))
const media=JSON.parse(readFileSync('03_원화/기록/sources.json'))
for(const k of ['james','no1_p03','no1_p04','no1_p10','no1_p11','no1_p24','no1_p44'])media[k]={file:k+'.jpg'}
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||process.env.HOME+'/.npm/_npx/9833c18b2d85bc59/node_modules/playwright')
const browser=await pw.chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']})
const page=await browser.newPage()
const err=[]
page.on('pageerror',e=>{err.push(e);console.error(e)})
page.on('console',e=>{if(e.type()==='log')console.log(e.text())})
try{
 await page.goto(pathToFileURL(resolve('05_모션/intro.html')).href)
 await page.evaluate(async ({media,data,short})=>{
 await introReady
 window.score=data;window.jaw=[]
 await Promise.all(Object.entries(media).map(async ([k,v])=>{const a=new Image();a.src='../03_원화/기록/'+v.file;await a.decode();art[k]=a}))
 if(short){screen2d.width=720;screen2d.height=1280}
 },{media,data,short})
 if(short){
 const buf=execFileSync('ffmpeg',['-v','error','-i',voice,'-af','highpass=f=120,lowpass=f=1900','-ar','12000','-ac','1','-f','f32le','-'],{maxBuffer:8000000})
 const samples=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
 const db=Array.from({length:data.total*30},(_,n)=>{let e=0;for(let i=n*400;i<n*400+400;i++)e+=(samples[i]||0)**2;return 10*Math.log10(e/400+1e-10)})
 let prev=0
 const jaw=db.map((v,i)=>{const avg=(db[i-1]||v)*.21+v*.53+(db[i+1]||v)*.26,peak=Math.max(...db.slice(Math.max(i-6,0),i+7));const out=v< -42?0:Math.min(1,Math.max(0,(avg-Math.max(-36,peak-15))/14));prev=prev*.3+out*.7;return prev<.13?0:prev})
 await page.evaluate(j=>window.jaw=j,jaw)
 }
 await page.addScriptTag({path:resolve(short?'05_모션/portrait.js':'05_모션/feature.js')})
 const frame=async n=>Buffer.from(await page.evaluate(n=>paintFilm(n),n),'base64')
 if(preview){
 let stamps=process.argv.slice(4).map(Number)
 if(!stamps.length) stamps=short?[.8,3.8,6.9,10,13.5,17.3,21,27,31,36,41,47,49.2,51.6,55.8]:data.cues.filter(x=>x.i>=0).map(x=>x.a+(x.b-x.a)*.67)
 mkdirSync(D+'/'+stem,{recursive:true})
 for(let i=0;i<stamps.length;i++)writeFileSync(D+'/'+stem+'/'+String(i).padStart(3,'0')+'.jpg',await frame(Math.round(stamps[i]*30)))
 }else{
 const a=short?0:Number(process.argv[3]||1800),b=short?data.total*30:Number(process.argv[4]||data.total*30)
 const clean=short&&process.argv.includes('--clean')
 const path=short?D+(clean?'/clean.mp4':'/short.mp4'):D+'/part-'+a+'.mp4'
 const opts=['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-']
 if(clean)opts.push('-i','06_검수/본편/쇼츠-이전판/수집의-마음-쇼츠-강조자막.mp4','-map','0:v','-map','1:a','-c:a','copy','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p')
 else if(short)opts.push('-i',D+'/titles.mov','-i',voice,'-filter_complex','[0:v]scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p[bg];[bg][1:v]overlay=0:700:format=auto,format=yuv420p[v]','-map','[v]','-map','2:a','-c:a','aac','-b:a','160k','-af','volume=-0.5dB')
 else opts.push('-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p')
 opts.push('-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','4','-crf',short?'16':'18','-metadata','comment=개인 연습용 · Typecast 종대','-movflags','+faststart',path)
 const ff=spawn('ffmpeg',opts,{stdio:['pipe','ignore','inherit']});const done=once(ff,'close')
 let last
 for(let n=a;n<b;n++){
  if(short||!last||n%2===0)last=await frame(n)
  if(!ff.stdin.write(last))await once(ff.stdin,'drain')
  if(n%900===0)console.log(n,b,new Date().toISOString())
 }
 ff.stdin.end()
 if((await done)[0])throw Error('encode')
 }
 if(err.length)throw err[0]
}finally{await browser.close()}
