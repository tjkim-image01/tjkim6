import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { validEmail, mailQueue, message, sites } from './mail.mjs'

const token = () => randomBytes(32).toString('hex')
const digest = value => createHash('sha256').update(value).digest('hex')
const derive = (password,salt) => promisify(scrypt)(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const states = ['접수','상담 중','확정','배송 중','완료','취소']
// 주문을 받는 사이트. 회원과 주문 목록은 모두 함께 쓴다.
const inquiryStates = ['접수','상담 중','답변 완료']
const frames = {none:'액자 없음',museum:'뮤지엄 프레임',wood:'우드 프레임'}
function reject(error,status=400) { throw Object.assign(new Error(error),{status}) }
function field(v,max,required=false) {
  if(typeof v !== 'string' || v.length>max || (required && !v.trim()) || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)) reject('입력 내용을 확인해 주세요.')
  return v.trim()
}
function contact(b) {
  const email = field(b.email,254,true).toLowerCase()
  if(!validEmail(email)) reject('이메일 주소를 확인해 주세요.')
  const phone = field(b.phone??'',30)
  if(phone && (!/^[+() 0-9.-]+$/.test(phone) || phone.replace(/\D/g,'').length<7)) reject('전화번호를 확인해 주세요.')
  return {name:field(b.name,60,true).replace(/\s+/g,' '),email,phone}
}
function products(){
  const raw=fs.readFileSync(new URL('../../web-project/008/catalog.js',import.meta.url),'utf8')
  const catalog=new Map()
  for(const i of JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1))) {
    if(catalog.has(i.no)) continue
    // 032의 장바구니와 같은 판매 상태 기준
    let h=2166136261
    for(let j=0;j<i.no.length;j++) h=Math.imul(h^i.no.charCodeAt(j),16777619)
    catalog.set(i.no, i.img.length && !i.ambiguous && (i.added || (h>>>0)%10!==0) ? i : null)
  }
  return catalog
}
// 008은 사용권만 다루므로 판매 상태와 관계없이 화면에 있는 모든 품번과 영인본 지도를 받는다.
function images(){
  const read=f=>fs.readFileSync(new URL('../../web-project/'+f,import.meta.url),'utf8')
  const raw=read('008/catalog.js'), titles=new Map()
  for(const m of read('assets/maps.js').matchAll(/\bid:\s*(\d+),[\s\S]*?\bko:\s*"([^"]+)",\s*latin:\s*"([^"]+)"/g))
    titles.set('REPL-'+m[1].padStart(2,'0'),m[3]+' — '+m[2])
  for(const i of JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1))) if(!titles.has(i.no)) titles.set(i.no,String(i.title||'Untitled').trim())
  return titles
}
export const defaultDir=path.join(os.homedir(),'.local/share/tjkim6/shop-032')
export function createShop({dir=defaultDir,transport}={}) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const file=path.join(dir,'admin-key.txt')
  if(!fs.existsSync(file)) fs.writeFileSync(file,token()+'\n',{mode:0o600,flag:'wx'})
  const adminKey=fs.readFileSync(file,'utf8').trim()
  if(adminKey.length<32) throw Error('관리자 키를 확인하세요.')
  const dbFile=path.join(dir,'orders.sqlite')
  const db=new DatabaseSync(dbFile)
  fs.chmodSync(dbFile,0o600)
  db.exec(`PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS members(
      id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE NOT NULL, phone TEXT,
      password BLOB NOT NULL, salt TEXT NOT NULL, active INTEGER DEFAULT 1, created TEXT);
    CREATE TABLE IF NOT EXISTS orders(
      number TEXT PRIMARY KEY, request TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL,
      created TEXT, member INTEGER REFERENCES members(id), name TEXT, email TEXT, phone TEXT,
      delivery TEXT, note TEXT, items TEXT, status TEXT DEFAULT '접수', memo TEXT DEFAULT '');
    CREATE INDEX IF NOT EXISTS member_orders ON orders(member);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, role TEXT, member INTEGER REFERENCES members(id), expires INTEGER);
  `)
  const columns=db.prepare('PRAGMA table_info(orders)').all().map(c=>c.name)
  if(!columns.includes('shop')) db.exec("ALTER TABLE orders ADD COLUMN shop TEXT DEFAULT '032'")
  if(!columns.includes('extra')) db.exec("ALTER TABLE orders ADD COLUMN extra TEXT DEFAULT '[]'")
  if(!columns.includes('channel')) db.exec("ALTER TABLE orders ADD COLUMN channel TEXT DEFAULT 'order'")
  const sql=s=>db.prepare(s)
  const unpack=o=>({...o,items:JSON.parse(o.items),extra:JSON.parse(o.extra||'[]'),shopName:sites[o.shop]||o.shop})
  const mail=mailQueue(db,dir,transport)
  let catalog, pictures
  const limits=new Map()
  function throttle(key,n){
    const now=Date.now()
    const entry=limits.get(key)
    if(!entry || entry.until<now) limits.set(key,{count:1,until:now+60000})
    else if(++entry.count>n) reject('잠시 후 다시 시도해 주세요.',429)
  }
  // 008 이미지 문의. topic 이 있으면 견적 · 구독 · 대량 계약 문의라 이미지가 없어도 받는다.
  // 결제는 받지 않는다. 사용 조건은 글로 남기고, 금액은 화면의 예시 금액임을 밝혀 저장한다.
  function licence(b){
    pictures ??= images()
    const topic=field(b.topic??'',80)
    if(!topic&&!b.items.length) reject('문의할 이미지를 골라 주세요.')
    const seen=new Set()
    const items=b.items.map(row=>{
      const title=pictures.get(row?.no)
      const option=field(row?.option,400,true), key=row.no+'|'+option
      if(!title || seen.has(key)) reject('이미지 번호를 확인할 수 없습니다. 장바구니를 확인해 주세요.')
      const price=row.price??null
      if(price===null?!topic:!Number.isSafeInteger(price)||price<0||price>1e9) reject('금액을 확인해 주세요.')
      seen.add(key)
      return {no:row.no,title,frame:option,price}
    })
    const total=b.total??0
    if(!Number.isSafeInteger(total)||total<0||total>1e11) reject('금액을 확인해 주세요.')
    const extra=[['문의 종류',topic||(total?'이미지 구매 문의':'학술용 무료 이용 문의')],['사용처',field(b.project??'',200,!topic)],['회사 · 기관',field(b.org??'',120)],['국가',field(b.country??'',60)],
      ['화면에 표시된 예시 금액',total?total.toLocaleString('ko-KR')+'원 (부가세 포함)':topic?'':'무료']].filter(r=>r[1])
    return {items,extra}
  }
  function inquiry(b,user) {
    const shop=field(b.shop,3,true)
    if(!Object.hasOwn(sites,shop)) reject('문의하신 사이트를 확인해 주세요.')
    if(b.agree!==true) reject('문의 정보 수집에 동의해 주세요.')
    const id=field(b.request,64,true)
    if(!/^[a-f0-9-]{32,64}$/i.test(id)) reject('접수 키를 확인해 주세요.')
    const name=field(b.name??'',60).replace(/\s+/g,' ') || '방문자'
    const address=field(b.contact,254,true)
    const phone=shop==='042' && b.kind && /^[+() 0-9.-]{7,30}$/.test(address) && address.replace(/\D/g,'').length>=7 ? address : ''
    const email=phone?'':address.toLowerCase()
    if(!phone && !validEmail(email)) reject('답변받을 이메일 주소를 확인해 주세요.')
    const note=field(b.note,3000,true)
    const kinds={find:'자료 찾기',sell:'소장 자료 소개',press:'취재 · 연구',show:'전시 · 대여'}
    const kind=shop==='042' && typeof b.kind==='string' && Object.hasOwn(kinds,b.kind) ? kinds[b.kind] : ''
    const extra=[['문의 종류',kind || '채팅 문의']]
    if(b.item && ['008','032'].includes(shop) && /^[A-Za-z0-9_.-]{1,64}$/.test(b.item)) extra.push(['품번',String(b.item)])
    const member=user?.id??null
    const delivery=email?'이메일 답변':'전화 답변'
    const fingerprint=digest(JSON.stringify(['inquiry',shop,member,name,email,phone,note,extra]))
    return save({channel:'inquiry',id,fingerprint,member,name,email,phone,delivery,note,items:[],shop,extra})
  }
  function submit(b,user) {
    const shop=b.shop??'032'
    if(!['032','008'].includes(shop)) reject('주문한 사이트를 확인해 주세요.')
    if(b.agree!==true) reject('문의를 위한 정보 수집에 동의해 주세요.')
    const id=field(b.request,64,true)
    if(!/^[a-f0-9-]{32,64}$/i.test(id)) reject('접수 키를 확인해 주세요.')
    const {name,email,phone}=contact(b)
    if(user && user.email!==email) reject('로그인한 회원 이메일을 사용해 주세요.')
    const delivery=shop==='008'?'이메일 답변':b.delivery
    if(shop==='032' && !['배송 상담','매장 수령','협의 후 결정'].includes(delivery)) reject('수령 방법을 선택해 주세요.')
    const note=field(b.note??'',3000)
    if(!Array.isArray(b.items)||(!b.items.length&&shop!=='008')||b.items.length>100) reject('한 번에 작품 1~100점을 신청해 주세요.')
    let items,extra=[]
    if(shop==='008') ({items,extra}=licence(b))
    else {
      catalog ??= products()
      const seen=new Set()
      items=b.items.map(row=>{
        const it=catalog.get(row?.no)
        if(!it || seen.has(row.no)) reject('품번 또는 판매 상태가 변경됐습니다. 장바구니를 확인해 주세요.')
        seen.add(row.no)
        if(typeof row.frame!=='string'||!Object.hasOwn(frames,row.frame)||(!['PRINT','MAP'].includes(it.cat) && row.frame!=='none')) reject('액자 선택을 확인해 주세요.')
        return {no:it.no,title:it.title,frame:frames[row.frame]}
      })
    }
    const member=user?.id??null
    const fingerprint=digest(JSON.stringify([member,name,email,phone,delivery,note,items,...(shop==='032'?[]:[shop,extra])]))
    return save({channel:'order',id,fingerprint,member,name,email,phone,delivery,note,items,shop,extra})
  }
  function save({channel,id,fingerprint,member,name,email,phone,delivery,note,items,shop,extra}){
    const old=sql('SELECT number,fingerprint FROM orders WHERE request=?').get(id)
    if(old) {
      if(old.fingerprint!==fingerprint) reject('이미 접수한 문의입니다. 내역을 확인해 주세요.',409)
      return {number:old.number}
    }
    throttle(channel,20)
    const now=new Date()
    const number=(channel==='inquiry'?'ASK-':'KOP-')+now.toISOString().slice(2,10).replaceAll('-','')+'-'+randomBytes(5).toString('hex').toUpperCase()
    db.exec('BEGIN IMMEDIATE')
    try {
      sql('INSERT INTO orders(number,request,fingerprint,created,member,name,email,phone,delivery,note,items,shop,extra,channel) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(number,id,fingerprint,now.toISOString(),member,name,email,phone,delivery,note,JSON.stringify(items),shop,JSON.stringify(extra),channel)
      mail.enqueue(number)
      db.exec('COMMIT')
    } catch(e) { db.exec('ROLLBACK'); throw e }
    mail.start()
    return {number}
  }
  async function handle(req,res,url,b) {
    const route=req.method+' '+url.pathname.slice('/__shop/'.length)
    const admin=route.includes(' admin/')
    const role=admin?'admin':'member'
    const key='kop_'+role
    const sid=digest((req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(key+'='))?.slice(key.length+1)||'')
    sql('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    const session=sql('SELECT member FROM sessions WHERE id=? AND role=?').get(sid,role)
    const user=session&&!admin?sql('SELECT id,name,email,phone FROM members WHERE id=? AND active=1').get(session.member):null
    function sessionCookie(id=null,logout=false) {
      const val=token(),age=logout?0:admin?28800:604800
      sql('DELETE FROM sessions WHERE id=?').run(sid)
      if(age) sql('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(val),role,id,Date.now()+age*1000)
      res.setHeader('Set-Cookie',key+'='+val+'; Path=/__shop/; Max-Age='+age+'; HttpOnly; SameSite=Strict')
      return {ok:true}
    }
    if(route==='POST admin/login') {
      throttle('admin',10)
      const supplied=field(b.key,128,true)
      const ticket=path.join(dir,'admin-ticket')
      if(!timingSafeEqual(Buffer.from(digest(supplied)),Buffer.from(digest(adminKey)))) {
        if(!fs.existsSync(ticket) || Date.now()-fs.statSync(ticket).mtimeMs>60000 ||
          !timingSafeEqual(Buffer.from(digest(supplied)),Buffer.from(digest(fs.readFileSync(ticket,'utf8').trim()))))
          reject('관리자 키를 확인해 주세요.',401)
        fs.unlinkSync(ticket)
      }
      return sessionCookie()
    }
    if(admin && !session) reject('관리자 로그인이 필요합니다.',401)
    if(route==='POST logout'||route==='POST admin/logout') return sessionCookie(null,true)
    if(route==='POST signup'||route==='POST login') {
      throttle('auth',12)
      const password=field(b.password,128,true)
      if(password!==b.password || password.length<10) reject('비밀번호는 앞뒤 공백 없이 10자 이상 입력해 주세요.')
      if(route==='POST signup'){
        if(b.agree!==true) reject('회원 정보 수집에 동의해 주세요.')
        const {name,email,phone}=contact(b)
        const salt=token(),secret=await derive(password,salt)
        const result=sql('INSERT OR IGNORE INTO members(name,email,phone,password,salt,created) VALUES(?,?,?,?,?,?)').run(name,email,phone,secret,salt,new Date().toISOString())
        if(!result.changes) reject('이미 등록한 이메일입니다. 로그인해 주세요.',409)
        return sessionCookie(result.lastInsertRowid)
      }
      const row=sql('SELECT * FROM members WHERE email=? AND active=1').get(field(b.email,254,true).toLowerCase())
      const actual=await derive(password,row?.salt||token())
      if(!row||!timingSafeEqual(actual,row.password)) reject('이메일과 비밀번호 또는 회원 상태를 확인해 주세요.',401)
      return sessionCookie(row.id)
    }
    if(route==='GET me') return {user,orders:user?sql('SELECT number,created,status,items,delivery,note,shop,extra,channel FROM orders WHERE member=? ORDER BY created DESC').all(user.id).map(unpack):[]}
    if(route==='POST inquiries') return inquiry(b,user)
    if(route==='POST orders') return submit(b,user)
    if(route==='GET admin/data'){
      const deliveries=sql('SELECT number,recipient,sent,attempts FROM mail').all()
      const mails=new Map()
      for(const m of deliveries) {
        if(!mails.has(m.number)) mails.set(m.number,[])
        mails.get(m.number).push(m)
      }
      const orders=sql('SELECT number,created,name,member,email,phone,delivery,note,items,status,memo,shop,extra,channel FROM orders ORDER BY created DESC').all()
        .map(o=>({...unpack(o),mail:mails.get(o.number)||[]}))
      const members=sql('SELECT id,name,email,phone,created,active FROM members ORDER BY id DESC').all()
      return {orders,members,states,inquiryStates,mail:mail.status()}
    }
    if(route==='POST admin/member'){
      if(!Number.isInteger(b.id)||typeof b.active!=='boolean') reject('회원 정보를 확인해 주세요.')
      if(!sql('UPDATE members SET active=? WHERE id=?').run(+b.active,b.id).changes) reject('회원을 찾지 못했습니다.',404)
      if(!b.active) sql('DELETE FROM sessions WHERE member=?').run(b.id)
      return {ok:true}
    }
    if(route==='POST admin/order'){
      const row=sql('SELECT channel FROM orders WHERE number=?').get(field(b.number,40,true))
      if(!(row?.channel==='inquiry'?inquiryStates:states).includes(b.status)) reject('주문 상태를 확인해 주세요.')
      if(!sql('UPDATE orders SET status=?,memo=? WHERE number=?').run(b.status,field(b.memo,2000),field(b.number,40,true)).changes) reject('주문을 찾지 못했습니다.',404)
      return {ok:true}
    }
    if(route==='GET admin/letter'){
      const o=sql('SELECT * FROM orders WHERE number=?').get(url.searchParams.get('number')||'')
      if(!o) reject('주문을 찾지 못했습니다.',404)
      const body=message(unpack(o))
      if(url.searchParams.get('format')==='eml'){
        const {default:nodemailer}=await import('nodemailer')
        const client=nodemailer.createTransport({streamTransport:true,buffer:true,newline:'windows'})
        const copy=await client.sendMail({...body,date:new Date(o.created),from:mail.status().sender||undefined,
          replyTo:o.email||undefined,disableFileAccess:true,disableUrlAccess:true})
        return {eml:copy.message.toString('base64')}
      }
      return body
    }
    if(route==='POST admin/connect'){
      const user=field(b.user,254,true).toLowerCase(),pass=field(b.pass,40,true).replace(/\s/g,'')
      if(!validEmail(user)||pass.length!==16) reject('발신 이메일과 16자리 앱 비밀번호를 확인해 주세요.')
      try { await mail.connect(user,pass) } catch { reject('Gmail 연결에 실패했습니다. 발신 주소와 앱 비밀번호, 네트워크를 확인해 주세요.',502) }
      return {ok:true}
    }
    if(route==='POST admin/disconnect'){mail.disconnect();return {ok:true}}
    if(route==='POST admin/retry'){mail.retry(field(b.number,40,true));return {ok:true}}
    reject('없는 주소입니다.',404)
  }
  return {handle,flush:mail.flush,close(){mail.stop();db.close()}}
}
