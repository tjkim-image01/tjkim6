(()=>{
  'use strict';
  const $=s=>document.querySelector(s), api=window.shopApi;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date=s=>new Date(s).toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'});
  const options=(values,current)=>values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('');
  const result=$('#results');
  let data, tab='orders', selected, people;
  function lock(){
    data=people=selected=null;
    $('#auth').hidden=false; $('#panel').hidden=$('#logout').hidden=true;
    $('#letter').close();$('#letter pre').textContent='';result.replaceChildren();
  }
  function showError(e) {
    if(e.message==='관리자 로그인이 필요합니다.') lock();
    $('#error').textContent=e.message;
    $('#error').scrollIntoView({block:'nearest'});
  }
  async function load(){
    $('#error').textContent='';
    try {data=await api('admin/data');}
    catch(e){lock();if(e.message!=='관리자 로그인이 필요합니다.')showError(e);return;}
    $('#auth').hidden=true;
    $('#panel').hidden=$('#logout').hidden=false;
    const pending=data.orders.filter(o=>o.channel==='inquiry'&&o.status==='접수').length;
    $('[data-tab=inquiry]').textContent='고객 문의'+(pending?' ('+pending+')':'');
    const list=new Map(data.members.map(m=>['m'+m.id,{...m,orders:[]}]));
    for(const o of data.orders){
      const key=o.member?'m'+o.member:'g'+(o.email||o.phone);
      if(!list.has(key)) list.set(key,{email:o.email,name:o.name,phone:o.phone,orders:[]});
      list.get(key).orders.push(o);
    }
    people=Array.from(list.values()).sort((a,b)=>(b.orders[0]?.created||b.created).localeCompare(a.orders[0]?.created||a.created));
    $('#filter').innerHTML=options(tab==='people'?['전체 고객','회원','비회원','이용 정지']:['전체 상태',...(tab==='inquiry'?data.inquiryStates:data.states)],$('#filter').value);
    render();
  }
  function render(){
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
    $('#filters').hidden=tab==='mail';
    if(tab==='mail') return settings();
    const inquiry=tab==='inquiry', members=tab==='people', q=$('#find').value.toLowerCase().trim(), filter=$('#filter').value;
    const rows=(members?people:data.orders).filter(x=>{
      if(!members && (x.channel==='inquiry')!==inquiry) return false;
      if($('#filter').selectedIndex>0 && !(members?(filter==='회원'?x.id:filter==='비회원'?!x.id:x.active===0):x.status===filter)) return false;
      return [x.name,x.email,x.phone,...(members?x.orders:[x]).flatMap(o=>[o.number,o.shopName,o.note,...o.extra.flat(),...o.items.map(i=>i.no+' '+i.title)])].join(' ').toLowerCase().includes(q);
    });
    const key=x=>members?(x.id?'m'+x.id:'g'+(x.email||x.phone)):x.number;
    const current=rows.find(x=>key(x)===selected)||rows[0];
    if(!current){
      result.innerHTML='<div class="store-blank"><h2>'+((q||$('#filter').selectedIndex>0)?'검색 결과가 없습니다':members?'등록된 고객이 없습니다':inquiry?'아직 접수한 고객 문의가 없습니다':'아직 접수한 주문이 없습니다')+'</h2><p>'+(data.mail.sender?'새로고침으로 최신 목록을 확인하세요.':'이메일 설정에서 발송 계정을 연결할 수 있습니다.')+'</p></div>';
      return;
    }
    selected=key(current);
    result.innerHTML=`<div class="admin-layout"><div class="admin-list"><p class="store-note">${members?'고객 '+rows.length+'명':(inquiry?'고객 문의 ':'주문 ')+rows.length+'건'}</p>${rows.map((x,n)=>`
      <button data-row="${n}" aria-pressed="${x===current}"><span>${esc(x.name)}　<b>${members?(x.id?(x.active?'회원':'이용 정지'):'비회원'):esc(x.status)}</b></span>
      <small>${members?esc(x.email||x.phone)+' · '+x.orders.length+'건':esc(x.shopName||'소장품 판매')+' · '+esc(x.number)+'<br>'+date(x.created)}</small></button>`).join('')}</div>
      <section class="admin-detail">${members?person(current):order(current)}</section></div>`;
    result.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{
      const offset=$('.admin-list').scrollTop;
      selected=key(rows[b.dataset.row]);render();$('.admin-list').scrollTop=offset;
      if(innerWidth<761) $('.admin-detail').scrollIntoView({block:'start'});
    });
  }
  function order(o) {
    const inquiry=o.channel==='inquiry';
    const remaining=o.mail.filter(m=>!m.sent);
    return `<div class="store-line"><h2>${esc(o.name)}</h2><span>${o.member?'회원':'비회원'}</span></div>
    <p class="store-note">${esc(o.number)}　·　${date(o.created)}</p>
    <p>${esc(o.shopName||'소장품 판매')}</p>
    ${o.email?`<a href="mailto:${esc(o.email)}?subject=${encodeURIComponent('[Kim’s Old Prints] '+o.number+' 문의 답변')}">${esc(o.email)} ↗</a>`:''}
    ${o.phone?`<a href="tel:${esc(o.phone)}">${esc(o.phone)}</a>`:''}
    <p>${esc(o.delivery)}${o.items.length?' · '+o.items.length+'점':''}</p>
    ${o.items.map(i=>`<p class="admin-item"><a href="${o.shop==='008'?'../008/index.html#/item/':'index.html#item/'}${encodeURIComponent(i.no)}" target="_blank" rel="noopener">${esc(i.title)}</a><br><small>${esc(i.no)}　·　${esc(i.frame)}</small></p>`).join('')}
    ${(o.extra||[]).map(([k,v])=>`<p class="store-note">${esc(k)}　${esc(v)}</p>`).join('')}
    <p class="admin-note">${inquiry?'문의 내용':'요청 사항'}　${esc(o.note||'없음')}</p>
    <form class="store-form" id="edit" method="post"><label>처리 상태<select name="status">${options(inquiry?data.inquiryStates:data.states,o.status)}</select></label>
      <label>내부 메모<textarea name="memo" rows="3" maxlength="2000">${esc(o.memo)}</textarea></label>
      <button class="btn btn-dark">변경 저장</button></form>
    <h3>이메일 발송</h3>
    ${o.mail.map(m=>`<p class="store-note">${esc(m.recipient)} · ${m.sent?'발송 완료 '+date(m.sent):!data.mail.sender?'계정 연결 대기':m.attempts>=5?'발송 실패':m.attempts?'재시도 대기':'발송 대기'}</p>`).join('')}
    <button class="link-btn" id="preview">메일 내용 보기</button> <button class="link-btn" id="download">이메일 파일 저장 (.eml)</button>
    ${remaining.length && data.mail.sender?'<button class="link-btn" id="retry">미발송 건 다시 시도</button>':''}`;
  }
  function person(p){
    return `<h2>${esc(p.name)}</h2><p>${esc(p.email)}　${esc(p.phone)}</p>
      ${p.id?`<p>가입일　${date(p.created)}</p><button class="btn btn-line" data-member="${p.id}" data-active="${p.active}">${p.active?'회원 이용 정지':'정지 해제'}</button>`:'<p class="store-note">같은 연락처로 접수한 비회원 주문과 문의을 모았습니다.</p>'}
      <h3>주문 · 문의 이력 · ${p.orders.length}건</h3>${p.orders.map(o=>`<p><button class="link-btn" data-order="${esc(o.number)}" data-channel="${esc(o.channel)}">${esc(o.number)}</button>${esc(o.status)}　${date(o.created)}</p>`).join('')}`;
  }
  function settings(){
    const {sender,recipients}=data.mail;
    const count=data.orders.filter(o=>o.mail.some(m=>!m.sent)).length;
    result.innerHTML=`<div class="order-layout"><section><h2>주문 · 고객 문의 알림</h2>
      <p>수신 주소</p>${recipients.map(r=>`<strong>${esc(r)}</strong><br>`).join('')||'<p>수신 주소를 등록해 주세요.</p>'}
      <p class="store-note">각 주소로 개별 발송합니다. 발송 대기 중인 주문과 문의는 ${count}건입니다.</p></section>
      <form id="connect" class="store-form" method="post"><h2>Gmail 발송 계정</h2>
      ${sender?`<p>연결됨 · ${esc(sender)}</p><button type="button" class="link-btn" id="disconnect">연결 해제</button>`:''}
      <label>보내는 이메일<input type="email" name="user" required autocomplete="off" value="${esc(sender)}"></label>
      <label>앱 비밀번호<input type="password" name="pass" required autocomplete="new-password" maxlength="40"></label>
      <p class="store-note"><a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">Google 앱 비밀번호 만들기 ↗</a><br>발송용 앱 비밀번호는 이 Mac의 매장 전용 폴더에 저장됩니다. 계정을 연결하면 대기 중인 주문과 문의부터 자동 발송됩니다.</p>
      <button class="btn btn-dark">연결하고 자동 발송 시작</button></form></div>`;
  }
  function changeTab(next,number){
    tab=next;selected=number;$('#find').value='';$('#filter').selectedIndex=0;load();
  }
  $('#auth').onsubmit=async e=>{
    e.preventDefault();
    try{await api('admin/login',{key:e.target.elements.key.value.trim()});e.target.reset();await load();}catch(e){showError(e);}
  };
  $('#logout').onclick=async()=>{try{await api('admin/logout',{});lock();}catch(e){showError(e);}};
  $('#refresh').onclick=load;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>changeTab(b.dataset.tab));
  $('#find').oninput=render;$('#filter').onchange=render;
  result.onsubmit=async e=>{
    e.preventDefault();
    const form=e.target, field=Object.fromEntries(new FormData(form)), submit=form.querySelector('.btn-dark');
    submit.disabled=true;submit.textContent='저장 중…';
    try {
      if(form.id==='edit') await api('admin/order',{...field,number:selected});
      else await api('admin/connect',field);
      await load();
    } catch(err){showError(err);submit.disabled=false;submit.textContent='다시 시도';}
  };
  result.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(!b) return;
    try{
      if(b.dataset.order) return changeTab(b.dataset.channel==='inquiry'?'inquiry':'orders',b.dataset.order);
      if(b.dataset.member){
        if(!confirm(b.textContent+' 처리를 진행할까요?')) return;
        await api('admin/member',{id:Number(b.dataset.member),active:b.dataset.active==='0'});await load();
      }
      if(b.id==='preview'){
        const m=await api('admin/letter?number='+encodeURIComponent(selected));
        $('#letter pre').textContent=m.subject+'\n\n'+m.text;$('#letter').showModal();
      }
      if(b.id==='download'){
        const number=selected;
        const m=await api('admin/letter?format=eml&number='+encodeURIComponent(number));
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(m.eml),c=>c.charCodeAt(0))],{type:'message/rfc822'}));
        a.download=number+'.eml';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      }
      if(b.id==='retry'){await api('admin/retry',{number:selected});await load();}
      if(b.id==='disconnect'&&confirm('발송 연결을 해제할까요? 주문과 문의는 계속 저장됩니다.')){await api('admin/disconnect',{});await load();}
    }catch(err){showError(err);}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted) load();});
  window.addEventListener('pagehide',lock);
  const authKey=location.hash.match(/^#entry=([a-f0-9]{64})$/);
  if(authKey){
    history.replaceState(null,'',location.pathname);
    api('admin/login',{key:authKey[1]}).then(load).catch(e=>{lock();showError(e);});
  } else load();
})();
