(function () {
  'use strict';
  async function api(path,body) {
    let response, data;
    try {
      response = await fetch('/__shop/'+path,body ? {
        method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
      } : {cache:'no-store'});
      data = await response.json();
    } catch {
      throw new Error('주문 서버와 연결되지 않았습니다. 연결을 확인한 뒤 다시 시도해 주세요.');
    }
    if (!response.ok) throw new Error(data.error || '잠시 후 다시 시도해 주세요.');
    return data;
  }
  window.shopApi=api;

  window.shopPage=async function({view,esc,cart,getCart,catalog,photo,frames,complete,openBag}) {
    const page=location.hash;
    const checkout=page==='#checkout', signup=page.startsWith('#signup');
    const back=page.includes('?order')?'?order':'';
    const root=document.createElement('section');
    root.className='store-page wrap';
    root.innerHTML='<p role="status">불러오는 중…</p>';
    view.replaceChildren(root);
    let user,orders;
    try { ({user,orders}=await api('me')); }
    catch(e) { root.innerHTML='<h1>연결을 확인해 주세요</h1><p>'+esc(e.message)+'</p><button class="btn btn-line">다시 시도</button>';root.querySelector('button').onclick=()=>location.reload();return; }
    if (!root.isConnected) return;
    function title(t) {return '<div class="store-kicker">KIM’S OLD PRINTS　/　SHOP</div><h1>'+t+'</h1>';}
    const name='<label>이름<input name="name" autocomplete="name" maxlength="60" required value="'+esc(user?.name)+'"></label>';
    const email='<label>이메일<input name="email" autocomplete="email" maxlength="254" type="email" required value="'+esc(user?.email)+'" '+(user?'readonly':'')+'></label>';
    const phone='<label>전화번호 <small>선택</small><input type="tel" name="phone" autocomplete="tel" maxlength="30" value="'+esc(user?.phone)+'"></label>';
    const password='<label>비밀번호 <small>10자 이상</small><input required name="password" type="password" minlength="10" maxlength="128" autocomplete="'+(signup?'new':'current')+'-password"></label>';
    const consent=text=>'<label class="agree"><input name="agree" type="checkbox" required><span>'+text+'</span></label>';
    const button=text=>'<p class="store-error" role="alert"></p><button class="btn btn-block btn-dark" type="submit">'+text+'</button>';
    const formAction=(fn)=>{
      const form=root.querySelector('form');
      form.onsubmit=async e=>{
        e.preventDefault();
        const submit=form.querySelector('[type=submit]');
        if(submit.disabled) return;
        submit.disabled=true;
        const error=form.querySelector('[role=alert]');
        error.textContent='';
        const body=Object.fromEntries(new FormData(form));
        body.agree=body.agree==='on';
        try {await fn(body);} catch(e) {error.textContent=e.message;}
        finally {submit.disabled=false;}
      };
    };
    if(checkout){
      let items=cart.map(({no,frame})=>({no,frame}));
      if(!items.length || items.some(i=>!catalog[i.no]||!frames[i.frame])){
        root.innerHTML=title('장바구니를 확인해 주세요')+'<a class="btn btn-dark" href="#/">작품 보러 가기</a>';
        return;
      }
      function lines(){return `${items.map(i=>`<li class="bag-item"><a class="bag-ph" href="#item/${encodeURIComponent(i.no)}">${photo(catalog[i.no],200)}</a>
            <div><p class="bag-meta">${esc(i.no)}</p><strong class="bag-title">${esc(catalog[i.no].title)}</strong><p class="bag-meta">${esc(frames[i.frame].ko)}</p></div></li>`).join('')}`;}
      root.innerHTML=title('주문 문의')+`
        <div class="order-layout"><div class="order-summary">
          <div class="store-line"><h2>선택한 작품 <small>${items.length}점</small></h2><button type="button" class="link-btn" id="editBag">장바구니 수정</button></div>
          <ul>${lines()}</ul>
          <p class="store-note">원본은 한 점씩 소장하고 있습니다. 문의를 남기시면 작품 상태와 재고를 확인해 액자와 배송비를 포함한 최종 금액을 이메일로 답변드립니다. 이 사이트에서는 결제하지 않습니다.</p>
        </div><form class="store-form" method="post">
          <h2>문의하시는 분</h2>
          ${user?'<p class="store-note">회원 문의 · <a href="#account">내 문의 보기</a></p>':`<p class="store-note">비회원으로도 문의할 수 있습니다.<br><a href="#account?order">로그인</a>　<a href="#signup?order">회원가입 후 문의</a></p>`}
          ${name}${email}${phone}
          <label>수령 방법<select name="delivery"><option>협의 후 결정</option><option>배송 상담</option><option>매장 수령</option></select></label>
          <label>요청 사항 <small>선택</small><textarea name="note" rows="8" maxlength="3000" placeholder="필요한 내용을 자유롭게 적어 주세요.&#10;예) 받고 싶은 날짜, 배송 지역, 액자 색과 크기, 선물 포장, 걸어 둘 공간, 세금계산서, 작품에 관해 궁금한 점"></textarea></label>
          ${consent('문의 상담과 진행 안내를 위해 이름, 이메일, 선택한 연락처와 요청 사항을 매장에서 저장하고 담당자에게 이메일로 전달하는 데 동의합니다.')}
          ${button('주문 문의하기')}
        </form></div>`;
      root.querySelector('#editBag').onclick=openBag;
      function updateBag(){
        if(!root.isConnected||!root.querySelector('#editBag')) return;
        items=getCart().map(({no,frame})=>({no,frame}));
        if(!items.length){location.hash='#/';return;}
        root.querySelector('.order-summary ul').innerHTML=lines();
        root.querySelector('.order-summary small').textContent=items.length+'점';
      }
      window.addEventListener('order-bag-closed',updateBag);
      window.addEventListener('hashchange',()=>window.removeEventListener('order-bag-closed',updateBag),{once:true});
      const request=sessionStorage.getItem('kop.request')||crypto.randomUUID();
      sessionStorage.setItem('kop.request',request);
      formAction(async body=>{
        const result=await api('orders',{...body,items,request});
        sessionStorage.removeItem('kop.request');
        complete(items);
        if(!root.isConnected) return;
        root.innerHTML=title('주문 문의가 접수되었습니다')+`<div class="store-receipt">
          <span>문의번호</span><strong>${esc(result.number)}</strong>
          <p>문의번호를 보관해 주세요. 작품과 가격을 확인한 후 남겨 주신 이메일로 직접 답변드리겠습니다.</p>
          ${user?'<a class="btn btn-line" href="#account">내 문의 확인</a> ':''}<a class="btn btn-dark" href="#/">작품 더 보기</a></div>`;
        window.scrollTo(0,0);
        root.querySelector('h1').tabIndex=-1;root.querySelector('h1').focus();
      });
      return;
    }
    root.classList.add('account-page');
    if(user){
      root.innerHTML=title('내 문의')+`
        <div class="store-line"><p>${esc(user.name)} 님 · ${esc(user.email)}</p><button class="link-btn">로그아웃</button></div>
        <p role="alert"></p>
        <p class="store-note">이 계정으로 Kim’s Old Prints의 다른 사이트에서도 로그인할 수 있습니다.</p>
        ${orders.map(o=>`<article class="my-order"><div class="store-line"><b>${esc(o.number)}</b><strong>${esc(o.status)}</strong></div>
          <p class="bag-meta">${o.shopName?esc(o.shopName)+' · ':''}${new Date(o.created).toLocaleString('ko-KR')} · ${esc(o.delivery)}</p>
          ${o.items.map(i=>`<p><a href="${o.shop==='008'?'../008/index.html#/item/':'#item/'}${encodeURIComponent(i.no)}">${esc(i.title)}</a><br><small>${esc(i.no)} · ${esc(i.frame)}</small></p>`).join('')}
          ${o.note?'<p>'+esc(o.note)+'</p>':''}</article>`).join('')||'<p class="store-note">회원으로 접수한 문의가 없습니다.</p>'}
        <a class="btn btn-line" href="${cart.length?'#checkout':'#/'}">${cart.length?'주문 문의로 이동':'작품 보러 가기'}</a>`;
      root.querySelector('button').onclick=async()=>{try{await api('logout',{});location.reload();}catch(e){root.querySelector('[role=alert]').textContent=e.message;}};
      return;
    }
    root.innerHTML=title(signup?'회원가입':'로그인')+`
      <form class="store-form" method="post">${signup?name:''}${email}${password}${signup?phone+consent('회원 식별과 문의 내역 관리를 위해 이름, 이메일과 선택한 전화번호를 저장하는 데 동의합니다.'):''}
      ${button(signup?'가입하기':'로그인')}</form>
      <p class="store-note"><a href="${signup?'#account':'#signup'}${back}">${signup?'이미 회원이신가요? 로그인':'회원가입'}</a>
      ${cart.length?'　<a href="#checkout">비회원 문의</a>':''}</p>`;
    formAction(async body=>{
      await api(signup?'signup':'login',body);
      if(root.isConnected) {
        if(back) location.hash='#checkout';
        else if(signup) location.hash='#account';
        else location.reload();
      }
    });
  };
})();
