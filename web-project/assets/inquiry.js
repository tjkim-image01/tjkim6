// 042 및 공통 메뉴의 고객 문의. 공개 피드백 저장소와 분리한다.
(() => {
  'use strict';
  const shop = document.currentScript.dataset.tjInquiry;
  const sites = {'042':'수집가 이야기','049':'연희동 작은 박물관','050':'지도 특별관','008':'학술 이미지숍','032':'소장품 판매','038':'작품 대여'};
  if (!sites[shop] || document.querySelector('[data-tj-inquiry-host]')) return;
  const host = document.createElement('div');
  host.setAttribute('data-tj-inquiry-host','');
  const root = host.attachShadow({mode:'open'});
  const $ = s => root.querySelector(s);
  root.innerHTML = `
    <style>
      :host{all:initial;position:fixed;left:0;bottom:0;width:0;height:0;z-index:2147483000;--inset:18px;--edge:calc(var(--inset) + env(safe-area-inset-bottom,0px) + var(--tj-fab-lift,0px))}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      button,input,textarea,.panel{font:15px/1.5 Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.015em;color:#182535}
      button{cursor:pointer;border:0;padding:0}
      button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #b3843b;outline-offset:2px}
      .fab{position:fixed;bottom:var(--edge);left:var(--inset);display:flex;align-items:center;justify-content:center;gap:7px;background:#13294b;color:#fcf8f0;box-shadow:0 4px 18px #08163138;border:1px solid #cdae7b;border-radius:26px;height:50px;padding:0 19px 0 15px;font-weight:600}
      .fab:hover,.send:hover{background:#213f67}
      .panel{position:fixed;left:var(--inset);bottom:var(--edge);width:min(378px,100vw - 2 * var(--inset));max-height:calc(100dvh - var(--edge) - 12px);border-radius:16px;overflow:auto;overscroll-behavior:contain;box-shadow:0 12px 45px #0e16263d,0 0 0 1px #101a2b16;background:#f5f1e9;word-break:keep-all;overflow-wrap:anywhere}
      header{position:sticky;top:0;z-index:1;background:#112744;color:#fff;display:flex;align-items:center;gap:12px;padding:16px 16px 16px 20px}
      header b{display:block;font-size:17px}
      .logo{font:18px/1.3 "KOP Caslon",Georgia,serif;color:#ebce99}
      .close{width:36px;height:36px;border-radius:50%;background:transparent;color:#fff;display:grid;place-items:center;margin-left:auto}
      .close:hover{background:#ffffff20}
      .thread{padding:18px;display:grid;gap:12px}
      .bubble{background:white;padding:14px 16px;border-radius:3px 15px 15px 15px;line-height:1.65;font-size:14px;white-space:pre-wrap}
      .bubble b{font-size:15px;color:#13294b}
      .hours{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px}
      .hours svg{color:#84632c}
      small{font-size:12px;color:#675f52}
      .mine{justify-self:end;max-width:92%;color:white;background:#203c60;border-radius:15px 3px 15px 15px}
      form{background:#fff;padding:18px 20px 20px;display:grid;gap:13px}
      label{display:block;font-size:13px;font-weight:600}
      input,textarea{width:100%;display:block;background:#fff;padding:10px 12px;font-size:16px;border-radius:7px;border:1px solid #cac6bf;margin-top:5px}
      input::placeholder,textarea::placeholder{color:#747981;font-size:14px}
      textarea{min-height:84px;resize:vertical}
      .agree{display:flex;gap:8px;align-items:flex-start;color:#575950;font-weight:400;font-size:12.5px}
      .agree input{width:16px;height:16px;margin:1px 0 0;flex:none;accent-color:#13294b}
      .send,.again{display:flex;align-items:center;justify-content:center;gap:9px;border-radius:7px;padding:11px 14px;background:#13294b;color:#fff;font-weight:600}
      .send:disabled{opacity:.55;cursor:progress}
      .again{margin:0 18px 18px;width:calc(100% - 36px)}
      .error{color:#913415;font-size:13px}
      .error:empty{display:none}
      .error a{color:inherit}
      @media(max-width:600px){:host{--inset:12px}.fab{padding:0;width:48px;height:48px}.fab span{display:none}.panel{max-height:calc(100dvh - 24px);bottom:calc(12px + env(safe-area-inset-bottom,0px))}}
      @media(max-height:550px){.panel{bottom:6px;max-height:calc(100dvh - 12px)}header{position:static;padding-block:10px}}
      @media print{:host{display:none}}
    </style>
    <button type="button" class="fab" aria-label="고객 문의 열기" aria-controls="chat" aria-expanded="false">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L4 20.5l1.2-4.8A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 10h7m-7 3.5h4"/></svg>
      <span>문의하기</span>
    </button>
    <section id="chat" class="panel" role="dialog" aria-label="고객 문의" hidden>
      <header><div><div class="logo"><i>Kim’s</i> Old Prints</div><b>고객 문의</b></div>
        <button type="button" class="close" aria-label="문의창 닫기"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4l12 12M4 16L16 4"/></svg></button>
      </header>
      <div class="thread" role="log" aria-live="polite">
        <div class="bubble"><div class="hours"><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg><b>업무시간　평일 09:00~18:00</b><small>한국 시간</small></div><span id="welcome"></span></div>
      </div>
      <form method="post">
        <label>답변받을 이메일<input name="contact" type="email" autocomplete="email" maxlength="254" placeholder="name@example.com" required></label>
        <label>문의 내용<textarea name="note" rows="3" maxlength="3000" placeholder="궁금한 내용을 남겨 주세요." required></textarea></label>
        <label class="agree"><input type="checkbox" name="agree" required><span>답변을 위해 이메일과 문의 내용을 매장에 저장하고 담당자에게 이메일로 전달하는 데 동의합니다.</span></label>
        <div class="error" role="alert"></div>
        <button class="send" type="submit">문의 보내기 <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M2 9L18 2l-6 16-3-6-7-3Zm7 3 9-10"/></svg></button>
      </form>
      <button type="button" class="again" hidden>추가 문의하기</button>
    </section>`;
  document.body.append(host);
  const panel=$('.panel'), fab=$('.fab'), form=$('form'), thread=$('.thread');
  const address=form.elements.contact, note=form.elements.note;
  const welcome=$('#welcome');
  function inHours(){
    const date=new Date(Date.now()+9*3600000);
    return date.getUTCDay()>0 && date.getUTCDay()<6 && date.getUTCHours()>=9 && date.getUTCHours()<18;
  }
  function greeting(){
    welcome.textContent=inHours()
      ? '안녕하세요. 궁금한 내용을 남겨 주시면 확인 후 이메일로 답변드리겠습니다.'
      : '지금은 업무시간 외입니다. 문의를 남겨 주시면 다음 업무시간에 이메일로 답변드리겠습니다.';
  }
  function product(){
    return ['008','032'].includes(shop) ? location.hash.match(/^#\/?item\/([a-z0-9._-]{1,64})$/i)?.[1] : undefined;
  }
  let account=window.TJAccount?.state?.user;
  function reset(){
    form.reset();form.hidden=false;$('.again').hidden=true;
    while(thread.children.length>1) thread.lastChild.remove();
    $('.error').replaceChildren();
  }
  function setAccount(user){
    if(account && account.id!==user?.id) reset();
    account=user;
    if(account && !address.value) address.value=account.email;
  }
  document.addEventListener('tj-account',e=>setAccount(e.detail.user));
  function open(){
    greeting();
    panel.hidden=false;fab.hidden=true;fab.setAttribute('aria-expanded','true');
    $('.close').focus({preventScroll:true});panel.scrollTop=0;
    if(window.TJAccount) setAccount(window.TJAccount.state.user);
    else if(window.shopApi) window.shopApi('me').then(data=>setAccount(data.user)).catch(()=>{});
  }
  function close(){
    panel.hidden=true;fab.hidden=false;fab.setAttribute('aria-expanded','false');
    fab.focus({preventScroll:true});
  }
  fab.onclick=open;$('.close').onclick=close;
  root.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close();}});
  document.addEventListener('pointerdown',event=>{if(!panel.hidden && !event.composedPath().includes(host)) close();});
  window.addEventListener('pagehide',()=>{reset();if(!panel.hidden)close();});
  window.addEventListener('hashchange',()=>{if(!panel.hidden)close();});
  function bubble(text,mine){
    const el=document.createElement('div');
    el.className='bubble'+(mine?' mine':'');
    el.textContent=text;
    thread.append(el);
  }
  const attempts=new WeakMap();
  async function send(source,body){
    const payload=JSON.stringify(body);
    let attempt=attempts.get(source);
    if(attempt?.payload!==payload){
      attempt={payload,id:crypto.randomUUID()};
      attempts.set(source,attempt);
    }
    const response=await fetch('/__shop/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,shop,request:attempt.id})});
    const data=await response.json();
    if(!response.ok || !data.number) throw new Error(data.error||'');
    attempts.delete(source);
    if(window.TJAccount?.state.user) window.TJAccount.refresh();
    return data.number;
  }
  function problem(el,e){
    el.textContent=e instanceof SyntaxError || e instanceof TypeError || !e.message
      ? '문의가 접수되지 않았습니다. 다시 시도하거나 이메일로 문의해 주세요. ' : e.message+' ';
    const link=document.createElement('a');
    link.href='mailto:tjkim@tmecca.com';link.textContent='tjkim@tmecca.com';
    el.append(link);
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const button=$('.send'), error=$('.error');
    if(button.disabled) return;
    const text=note.value.trim();
    if(!text){error.textContent='문의 내용을 적어 주세요.';note.focus();return;}
    error.replaceChildren();button.disabled=true;
    address.readOnly=note.readOnly=true;
    try {
      const number=await send(form,{contact:address.value.trim(),note:text,name:account?.name||'',agree:form.elements.agree.checked,item:product()});
      bubble(text,true);
      bubble('문의가 접수되었습니다. 남겨주신 이메일로 답변드리겠습니다.\n문의번호　'+number);
      form.hidden=true;$('.again').hidden=false;
      panel.scrollTop=panel.scrollHeight;
      if(!panel.hidden) $('.again').focus({preventScroll:true});
    } catch(e){problem(error,e);panel.scrollTop=panel.scrollHeight;}
    finally {button.disabled=false;address.readOnly=note.readOnly=false;}
  };
  $('.again').onclick=()=>{
    form.hidden=false;$('.again').hidden=true;note.value='';form.elements.agree.checked=false;
    panel.scrollTop=panel.scrollHeight;note.focus();
  };
  if(shop==='042'){
    const ask=document.querySelector('#askForm'),done=document.querySelector('#askDone');
    ask.onsubmit=async e=>{
      e.preventDefault();
      const button=ask.querySelector('[type=submit]');
      if(button.disabled)return;
      const v=Object.fromEntries(new FormData(ask));
      button.disabled=true;done.hidden=false;done.textContent='접수 중…';
      try{
        const number=await send(ask,{kind:v.kind,name:v.name,contact:v.contact,note:v.msg,agree:v.agree==='on'});
        ask.reset();
        done.textContent='문의가 접수되었습니다. 남겨주신 연락처로 답변드리겠습니다. 문의번호 '+number;
      }catch(e){problem(done,e);}
      finally{button.disabled=false;}
    };
  }
})();
