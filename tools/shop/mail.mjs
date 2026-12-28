import fs from 'node:fs'
import path from 'node:path'

export const validEmail = s => typeof s === 'string' && s.length <= 254 &&
  /^[a-z0-9_+.'%~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(s)

export const sites = {'042':'수집가 이야기','049':'연희동 작은 박물관','050':'지도 특별관','008':'학술 이미지숍','032':'소장품 판매','038':'작품 대여'}
export function message(o) {
  if (o.channel === 'inquiry') {
    const site = sites[o.shop]
    return {
      subject: '[Kim’s Old Prints] 고객 문의 · ' + site + ' · ' + o.number,
      text: [
        'Kim’s Old Prints  |  ' + site, '문의번호  ' + o.number,
        '접수일  ' + new Date(o.created).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}) + ' (한국 시간)',
        '고객  ' + o.name, '회신 연락처  ' + (o.email || o.phone),
        ...o.extra.map(([k,v])=>k+'  '+v), '', '문의 내용', o.note, '',
        o.email ? '이 메일에 답장하면 고객 이메일로 연결됩니다.' : '남겨주신 전화번호로 회신해 주세요.'
      ].join('\n')
    }
  }
  const image = o.shop === '008', extra = o.extra || []
  return {
    subject: '[Kim’s Old Prints] ' + (image ? '이미지 문의 ' : '주문 문의 ') + o.number + (o.items.length ? ' · ' + o.items.length + '점' : ''),
    text: [
      'Kim’s Old Prints  |  ' + (sites[o.shop] || sites['032']), '',
      '문의번호  ' + o.number, '접수일  ' + new Date(o.created).toLocaleString('ko-KR',{ timeZone:'Asia/Seoul' }) + ' (한국 시간)',
      '고객  ' + o.name + (o.member ? ' (회원)' : ' (비회원)'), '이메일  ' + o.email,
      '전화번호  ' + (o.phone || '미입력'), '수령 방법  ' + o.delivery, '',
      ...(extra.length ? [...extra.map(([k,v]) => k + '  ' + v), ''] : []),
      ...o.items.map((i,n) => (n+1) + '. ' + i.title + '\n    ' + i.no + ' · ' + i.frame),
      '', '요청 사항', o.note || '없음', '', image ? '이미지 사용 권리와 최종 금액을 확인한 뒤 안내해 주세요.' : '재고와 최종 가격을 확인한 뒤 안내해 주세요.',
      '이 메일에 답장하면 고객 이메일(' + o.email + ')로 갑니다.'
    ].join('\n')
  }
}

export function mailQueue(db,dir,transport = async config => {
  const {default:nodemailer} = await import('nodemailer')
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true, auth: config,
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true
  })
}) {
  const recipients = path.join(dir,'recipients.json')
  const settings = path.join(dir,'gmail.json')
  const read = (file,defaultValue) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : defaultValue
  const to = read(recipients,[])
  if (!Array.isArray(to) || !to.every(validEmail)) throw Error('수신 주소를 확인해 주세요.')
  let auth = read(settings,null)
  db.exec(`CREATE TABLE IF NOT EXISTS mail(
    number TEXT REFERENCES orders(number), recipient TEXT, sent TEXT, attempts INTEGER DEFAULT 0,
    next INTEGER DEFAULT 0, PRIMARY KEY(number,recipient))`)
  let running = false
  async function flush() {
    if (!auth || running) return
    running = true
    try {
      for (;;) {
        const row = db.prepare('SELECT * FROM mail WHERE sent IS NULL AND next<=? AND attempts<5 ORDER BY rowid LIMIT 1').get(Date.now())
        if (!row) break
        const order = db.prepare('SELECT * FROM orders WHERE number=?').get(row.number)
        const body = message({...order,items:JSON.parse(order.items),extra:JSON.parse(order.extra||'[]')})
        try {
          const client = await transport(auth)
          await client.sendMail({from:auth.user,to:row.recipient,replyTo:order.email || undefined,...body})
          db.prepare('UPDATE mail SET sent=? WHERE number=? AND recipient=?').run(new Date().toISOString(),row.number,row.recipient)
        } catch {
          db.prepare('UPDATE mail SET attempts=attempts+1,next=? WHERE number=? AND recipient=?')
            .run(Date.now()+60000*3**row.attempts,row.number,row.recipient)
        }
      }
    } finally { running = false }
  }
  const start = () => flush().catch(() => console.error('032 주문 메일 대기열을 확인해 주세요.'))
  const timer = setInterval(start,30000)
  timer.unref()
  start()
  return {
    enqueue(number) {
      for(const recipient of to) db.prepare('INSERT INTO mail(number,recipient) VALUES(?,?)').run(number,recipient)
    },
    start, flush, stop:()=>clearInterval(timer),
    status:()=>({sender:auth?.user || '',recipients:to}),
    retry(number) {
      db.prepare('UPDATE mail SET attempts=0,next=0 WHERE number=? AND sent IS NULL').run(number)
      start()
    },
    async connect(user,pass) {
      const config={user,pass}
      const client = await transport(config)
      await client.verify()
      fs.writeFileSync(settings+'.tmp',JSON.stringify(config),{mode:0o600})
      fs.renameSync(settings+'.tmp',settings)
      auth = config
      start()
    },
    disconnect() {
      fs.rmSync(settings,{force:true})
      auth = null
    }
  }
}
