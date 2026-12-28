import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { createShop } from './shop.mjs'

const recipients=['one@example.invalid','two@example.invalid']
const form={email:'buyer@example.invalid',name:'고객',password:'QA-Password-Test',agree:true}
const order={...form,delivery:'매장 수령',items:[{no:'AMAC231209158',frame:'wood',title:'무시할 값'}],note:'매장 수령 희망',request:randomUUID()}
function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shop032-'))
  fs.writeFileSync(path.join(dir,'recipients.json'),JSON.stringify(recipients))
  const sent=[]
  let fail=true
  const transport=async()=>({
    verify:async()=>true,
    sendMail:async m=>{
      if(fail && m.to===recipients[1]) throw Error('temporary failure')
      sent.push(m)
    }
  })
  let shop=createShop({dir,transport})
  t.after(()=>{shop.close();fs.rmSync(dir,{recursive:true,force:true})})
  function client(){
    const cookies=new Map()
    return async (route,body)=>{
      const req={method:body?'POST':'GET',headers:{cookie:[...cookies].map(([k,v])=>k+'='+v).join('; ')}}
      const res={setHeader(k,v){const [name,value]=v.split(';')[0].split('=');cookies.set(name,value)}}
      return shop.handle(req,res,new URL('http://localhost/__shop/'+route),body||{})
    }
  }
  return {client,sent,dir,key:fs.readFileSync(path.join(dir,'admin-key.txt'),'utf8').trim(),
    restart(){shop.close();shop=createShop({dir,transport})},recover(){fail=false}}
}

test('비회원 주문, 품번 검증, 중복 접수 방지, 재시작 후 알림과 수신자별 재시도',async t=>{
  const s=setup(t), c=s.client()
  await assert.rejects(c('admin/data'),{status:401})
  await assert.rejects(c('admin/login',{key:'wrong'}),{status:401})
  await assert.rejects(c('orders',{...order,items:[{no:'missing',frame:'wood'}]}),{status:400})
  await assert.rejects(c('orders',{...order,agree:false}),{status:400})
  await assert.rejects(c('orders',{...order,items:[{no:order.items[0].no,frame:'other'}]}),{status:400})
  const {number}=await c('orders',order)
  assert.equal((await c('orders',order)).number,number)
  await assert.rejects(c('orders',{...order,name:'다른 고객'}),{status:409})
  s.restart()
  await c('admin/login',{key:s.key})
  const data=await c('admin/data')
  assert.equal(data.orders.length,1)
  assert.equal(data.orders[0].mail.length,2)
  assert.equal(data.orders[0].member,null)
  assert.equal(data.orders[0].items[0].frame,'우드 프레임')
  assert.notEqual(data.orders[0].items[0].title,'무시할 값')
  assert.equal(s.sent.length,0)
  const {eml}=await c('admin/letter?format=eml&number='+number)
  assert.match(Buffer.from(eml,'base64').toString(),/Reply-To: buyer@example.invalid/i)
  await c('admin/connect',{user:'out@example.invalid',pass:'1234567890123456'})
  await new Promise(r=>setImmediate(r))
  assert.equal(s.sent.length,1)
  assert.match(s.sent[0].text,/매장 수령 희망/)
  assert.match(s.sent[0].text,/우드 프레임/)
  assert.equal((await c('admin/data')).orders[0].mail.filter(m=>m.attempts===1).length,1)
  s.recover()
  await c('admin/retry',{number})
  await new Promise(r=>setImmediate(r))
  assert.deepEqual(s.sent.map(m=>m.to),recipients)
  assert.equal((await c('admin/data')).orders[0].mail.filter(m=>m.sent).length,2)
  await c('admin/logout',{})
  await assert.rejects(c('admin/data'),{status:401})
})
test('회원 주문은 본인만 조회, 같은 이메일의 비회원 주문과 내부 메모는 별도 관리',async t=>{
  const s=setup(t), a=s.client(), b=s.client(), admin=s.client()
  await a('orders',order)
  await a('signup',form)
  await assert.rejects(b('signup',form),{status:409})
  assert.equal((await a('me')).orders.length,0)
  const {number}=await a('orders',{...order,request:randomUUID()})
  await b('signup',{...form,email:'b@example.invalid'})
  assert.equal((await b('me')).orders.length,0)
  await assert.rejects(b('admin/data'),{status:401})
  await admin('admin/login',{key:s.key})
  const memo='비공개 메모'
  await admin('admin/order',{number,status:'확정',memo})
  assert.equal((await a('me')).orders[0].status,'확정')
  assert.equal((await a('me')).orders[0].memo,undefined)
  assert.ok(!(await admin('admin/letter?number='+number)).text.includes(memo))
  await a('logout',{})
  await a('login',form)
  const {user}=await a('me')
  assert.equal(user.password,undefined)
  await admin('admin/member',{id:user.id,active:false})
  assert.equal((await a('me')).user,null)
  await assert.rejects(a('login',form),{status:401})
  await admin('admin/member',{id:user.id,active:true})
  await a('login',form)
  assert.equal((await a('me')).orders.length,1)
})
test('008 이미지 사용 신청도 같은 회원과 주문 목록에 저장',async t=>{
  const s=setup(t), a=s.client(), admin=s.client()
  const image={...form,shop:'008',project:'역사 교과서',org:'출판사',country:'Korea',total:77000,note:'표지에 크게 쓰고 싶습니다',
    items:[{no:'AMAC231209158',option:'Editorial 편집 · 책 본문',price:70000},{no:'REPL-01',option:'Academic 학술 · 논문',price:0}],request:randomUUID()}
  await a('signup',form)
  await assert.rejects(a('orders',{...image,project:''}),{status:400})
  await assert.rejects(a('orders',{...image,shop:'999'}),{status:400})
  await assert.rejects(a('orders',{...image,items:[{no:'missing',option:'x',price:0}]}),{status:400})
  await assert.rejects(a('orders',{...image,items:[{...image.items[0],price:-1}]}),{status:400})
  const {number}=await a('orders',image)
  assert.equal((await a('orders',image)).number,number)
  await a('orders',{...order,request:randomUUID()})
  const {orders}=await a('me')
  assert.deepEqual(orders.map(o=>o.shop).sort(),['008','032'])
  const mine=orders.find(o=>o.number===number)
  assert.equal(mine.shopName,'학술 이미지숍')
  assert.match(mine.items[1].title,/조선왕국전도/)
  assert.deepEqual(mine.extra.slice(0,2),[['문의 종류','이미지 구매 문의'],['사용처','역사 교과서']])
  assert.equal(mine.note,'표지에 크게 쓰고 싶습니다')
  await assert.rejects(a('orders',{...image,items:[],request:randomUUID()}),{status:400})
  await assert.rejects(a('orders',{...order,items:[],request:randomUUID()}),{status:400})
  const quote=await a('orders',{...form,shop:'008',topic:'월 구독 문의',items:[],note:'지도 위주로',request:randomUUID()})
  assert.ok((await a('me')).orders.some(o=>o.number===quote.number&&o.items.length===0&&o.extra.length===1))
  await admin('admin/login',{key:s.key})
  const letter=await admin('admin/letter?number='+number)
  assert.match(letter.subject,/이미지 문의/)
  assert.match(letter.text,/역사 교과서/)
})
test('기존 DB에 새 칸을 더해도 예전 주문이 그대로 보인다',async t=>{
  const s=setup(t), a=s.client()
  await a('signup',form)
  const {number}=await a('orders',{...order,request:randomUUID()})
  const {DatabaseSync}=await import('node:sqlite')
  const db=new DatabaseSync(path.join(s.dir,'orders.sqlite'))
  db.exec('ALTER TABLE orders DROP COLUMN shop; ALTER TABLE orders DROP COLUMN extra')
  db.close()
  s.restart()
  const [old]=(await a('me')).orders
  assert.equal(old.number,number)
  assert.equal(old.shop,'032')
  assert.deepEqual(old.extra,[])
})

test('여섯 고객 문의창에서 비공개로 접수하고 매장 두 곳에 개별 알림',async t=>{
  const s=setup(t), a=s.client(), other=s.client(), admin=s.client()
  const inquiry={contact:'guest@example.invalid',note:'열람 가능한가요?',agree:true,shop:'042',request:randomUUID()}
  for(const bad of [{shop:'040'},{agree:false},{contact:'wrong'},{note:' '},{note:'x'.repeat(3001)}]){
    await assert.rejects(a('inquiries',{...inquiry,...bad}),{status:400})
  }
  await a('signup',form)
  const first=await a('inquiries',{...inquiry,contact:form.email})
  assert.match(first.number,/^ASK-/)
  assert.equal((await a('inquiries',{...inquiry,contact:form.email})).number,first.number)
  assert.equal((await a('me')).orders.length,1)
  for (const shop of ['049','050','008','032','038']){
    await other('inquiries',{...inquiry,shop,item:'REPL-01',request:randomUUID()})
  }
  await other('inquiries',{...inquiry,kind:'press',contact:'010-0000-0000',request:randomUUID()})
  assert.deepEqual((await other('me')).orders,[])
  await assert.rejects(other('admin/letter?number='+first.number),{status:401})
  s.restart()
  await admin('admin/login',{key:s.key})
  const data=await admin('admin/data')
  assert.equal(data.orders.length,7)
  assert.ok(data.orders.every(o=>o.channel==='inquiry' && o.mail.length===2))
  assert.equal(new Set(data.orders.map(o=>o.shopName)).size,6)
  const item=data.orders.find(o=>o.shop==='032')
  assert.equal(item.extra[1][1],'REPL-01')
  await assert.rejects(admin('admin/order',{number:first.number,status:'배송 중',memo:''}),{status:400})
  await admin('admin/order',{number:first.number,status:'답변 완료',memo:'내부 메모입니다'})
  assert.equal((await a('me')).orders[0].status,'답변 완료')
  assert.equal(s.sent.length,0)
  s.recover()
  await admin('admin/connect',{user:'out@example.invalid',pass:'1234567890123456'})
  await new Promise(r=>setImmediate(r))
  assert.equal(s.sent.length,14)
  const letters=s.sent.filter(m=>m.subject.includes(first.number))
  assert.deepEqual(letters.map(m=>m.to),recipients)
  assert.equal(letters[0].replyTo,form.email)
  assert.match(letters[0].text,/열람 가능한가요/)
  assert.doesNotMatch(letters[0].text,/내부 메모/)
  assert.ok(s.sent.some(m=>m.text.includes('취재 · 연구')&&!m.replyTo))
})
