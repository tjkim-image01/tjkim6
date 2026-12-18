/** Run with Node and FFmpeg. The face plate stays registered for every exposure. */
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const ff=(...args)=>execFileSync('ffmpeg',['-v','error',...args],{maxBuffer:24*1024**2})
const artwork='02_인물/강사-일본애니-'
const audio='04_음성/scene-01-더젊은톤-'
const output='07_검수_완성/일본애니-대화입-v2'
const filters=['-f','rawvideo','-pix_fmt','rgba','-s','1122x1402','-i','pipe:0']
function loadCel(name,filter='null'){
  return ff('-i',artwork+name+'.png','-vf',filter,'-f','rawvideo','-pix_fmt','rgba','-')
}
const base=loadCel('닫은입')
const small=loadCel('살짝열린입')
// Original closeup spans x=412..711, y=340..539. Align corners to (510,434), (614,429).
const talk=loadCel('대화입-원화','scale=300:200:flags=lanczos')
const clamp=x=>Math.min(1,Math.max(0,x))
function cel(src){
  const pose=Buffer.from(base)
  for(let y=409;y<=477;y++) for(let x=488;x<=634;x++){
    const u=(x-562)/72, v=(y-442+u*3)/34
    let t=clamp((1-u*u-v*v)/.42)
    t=t*t*(3-2*t)
    if(!t)continue
    const to=4*(y*1122+x)
    const from=src===talk?4*((y-340)*300+x-412):to
    for(let k=0;k<3;k++)pose[to+k]=Math.round(base[to+k]*(1-t)+src[from+k]*t)
  }
  return pose
}
const poses=[base,cel(small),cel(talk)]
const frames=poses.map((input,i)=>{
  if(i===2)execFileSync('ffmpeg',['-v','error','-y',...filters,'-frames:v','1',artwork+'대화입.png'],{input})
  return execFileSync('ffmpeg',['-v','error',...filters,'-i','03_배경/고서점-일본애니.png',
    '-filter_complex','[0:v]scale=602:752:flags=lanczos,format=rgba[man];[1:v]scale=1280:720:flags=lanczos,format=rgb24[bg];[bg][man]overlay=688:30:format=rgb,format=yuv420p',
    '-frames:v','1','-f','rawvideo','-'],{input,maxBuffer:2*1024**2})
})
// Exposure sheet at 24 fps. 0 = rest, 1 = small, 2 = conversational accent.
// The first three phrases are timed by hand to the recording.
const keys=[
  [0,0],[10,1],[13,2],[16,1],[17,0],[19,1],[22,1],[24,0],
  [29,1],[31,2],[34,1],[36,2],[38,1],[40,0],[41,1],[46,0],
  [48,1],[49,2],[51,1],[54,2],[56,1],[57,0],[59,1],[63,0],[64,1],[65,2],[67,1],[69,0],
  [125,1],[126,2],[130,1],[135,0],[143,1],[148,2],[151,1],[152,2],[154,0],
  [156,2],[159,1],[162,2],[165,1],[167,0],[169,1],[171,2],[173,1],[179,0],
  [188,1],[191,2],[193,1],[194,2],[197,0],[199,1],[201,2],[203,1],[205,2],[207,1],[210,0],
  [212,1],[214,2],[216,1],[218,0],
  [245,1],[250,2],[253,0],[254,1],[257,0],[259,2],[262,1],[263,0],
  [265,1],[267,2],[269,1],[273,2],[276,1],[280,2],[283,1],[287,0]
]
function sequence(voice,duration){
  const pcm=ff('-i',voice,'-af','highpass=f=120,lowpass=f=1600','-ar','12000','-ac','1','-f','f32le','-')
  const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
  const db=Array.from({length:duration*24},(_,i)=>{
    const chunk=samples.subarray(i*500,(i+1)*500)
    return 10*Math.log10(1e-9+chunk.reduce((s,v)=>s+v*v,0)/500)
  })
  // For later phrases, keep an opening over a syllable, release in its trough.
  const levels=db.map((x,i)=>.2*(db[i-1]??x)+.55*x+.25*(db[i+1]??x))
  let state=0, last=0
  return db.map((x,i)=>{
    if(i<288)return keys.findLast(([start])=>start<=i)[1]
    const level=levels[i]
    let next=level < -35?0:level > (state===2?-17.5:-15.8)?2:1
    if(state===2 && next===0)next=1
    if(state===0 && next===2)next=1
    if(x < -48) next=0
    if(next!==state && (i-last>=2 || x < -48 || (state===0 && x > -23))){
      state=next
      last=i
    }
    return state
  })
}
async function render(duration){
  const voice=audio+(duration===12?'시안':'60s')+'.wav'
  const plan=sequence(voice,duration)
  const enc=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','yuv420p','-s','1280x720','-r','24','-i','-',
    '-i',voice,'-t',String(duration),'-c:v','libx264','-crf','15','-preset','fast','-c:a','aac','-b:a','192k',
    '-movflags','+faststart',output+'-'+duration+'s.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(enc,'close')
  for(const p of plan)if(!enc.stdin.write(frames[p]))await once(enc.stdin,'drain')
  enc.stdin.end()
  if((await done)[0]!==0)throw Error('Encoding failed')
  console.log(duration,frames.map((_,k)=>plan.filter(p=>p===k).length))
}
await render(12)
await render(60)
