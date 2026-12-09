const PAGE = document.body.dataset.page;
const INSTAGRAM = 'https://www.instagram.com/spicysidechic/';
const LOGO = './assets/brand-kit/spicy-side-chic-logo.png';
const WORDMARK = './assets/brand-kit/spicy-side-chic-wordmark.png';
const LOADER_ART = './assets/local-artwork/embedded-f161e549f04baa22.png';

function mountPageLoader() {
  let loader = document.querySelector('#site-loader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'site-loader';
    loader.className = 'site-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-label', 'Loading Spicy Side Chic');
    loader.innerHTML = `<div class="site-loader-content"><img class="site-loader-logo" src="${LOADER_ART}" alt="" width="1312" height="1199"><p>Getting the good stuff ready</p><span class="site-loader-track" aria-hidden="true"><i></i></span></div>`;
    document.body.prepend(loader);
  }
  document.documentElement.classList.add('site-is-loading');

  const startedAt = Date.now();
  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    const wait = Math.max(0, 420 - (Date.now() - startedAt));
    window.setTimeout(() => {
      loader.classList.add('is-hidden');
      document.documentElement.classList.remove('site-is-loading');
    }, wait);
  };

  // Normal page readiness dismisses the screen; the timeout handles failed or
  // unusually slow asset requests so the page can never remain covered.
  if (document.readyState === 'complete') dismiss();
  else window.addEventListener('load', dismiss, { once: true });
  window.setTimeout(dismiss, 3000);
  window.addEventListener('pageshow', dismiss, { once: true });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.matches('.order-cta')) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    if (destination.pathname === location.pathname && destination.search === location.search && destination.hash) return;
    loader.classList.remove('is-hidden');
    document.documentElement.classList.add('site-is-loading');
  });
}

function mountShell() {
  const links = [['home','Home','./index.html'],['menu','Menu','./menu.html'],['story','Our Story','./story.html'],['contact','Contact','./contact.html']];
  if (!document.querySelector('#site-header header.site-header')) {
    document.querySelector('#site-header').innerHTML = `<header class="site-header"><div class="header-inner shell"><a class="mobile-menu-link" href="./menu.html">Menu</a><a class="brand" href="./index.html" aria-label="Spicy Side Chic home"><img class="brand-logo" src="./assets/brand-kit/spicy-side-chic-wordmark.png" width="1312" height="790" alt="Spicy Side Chic"></a><nav class="main-nav" id="main-nav" aria-label="Main navigation">${links.map(([id,label,url])=>`<a href="${url}" ${PAGE===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav><a class="button button-red header-order order-cta" href="./contact.html">Order Now</a><button class="menu-toggle" id="menu-toggle" type="button" aria-label="Open menu" aria-controls="main-nav" aria-expanded="false"><span></span><span></span><span></span></button></div></header>`;
  }
  document.querySelector('#site-footer').innerHTML = `<footer class="site-footer"><div class="shell"><div class="footer-grid"><div class="footer-brand"><a href="./index.html" aria-label="Spicy Side Chic home"><img src="${WORDMARK}" width="1312" height="790" loading="lazy" alt="Spicy Side Chic"></a><p>Ghanaian-inspired Afro-fusion street food with a little extra attitude.</p></div><div class="footer-column"><h3>Explore</h3><a href="./index.html">Home</a><a href="./menu.html">Menu</a><a href="./story.html">Our Story</a><a href="./contact.html">Contact</a></div><div class="footer-column"><h3>Find us</h3><p>Manchester, UK</p><a class="instagram-link" href="${INSTAGRAM}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="6" r="1.25" fill="currentColor"/></svg><span>@spicysidechic</span></a><div id="extra-contact-links"></div></div><div class="footer-column"><h3>Good to know</h3><p>Collection & delivery</p><p><span id="footer-days">Friday–Sunday</span></p><p><span id="footer-hours">1 PM – 9 PM</span></p></div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} Spicy Side Chic</span><a class="sitehoney-credit" href="https://sitehoney.co.uk/" target="_blank" rel="noopener noreferrer">Made with <span class="sitehoney-heart" aria-label="love">❤️</span> by <strong>Site Honey</strong></a></div></div></footer>`;
  const toggle = document.querySelector('#menu-toggle');
  const nav = document.querySelector('#main-nav');
  const setMenuOpen=open=>{
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
    nav.classList.toggle('is-open',open);
    document.body.classList.toggle('menu-open',open);
    // A transformed header makes the fixed navigation relative to the header.
    if(open)document.querySelector('#site-header').classList.remove('mobile-header-hidden');
  };
  toggle.addEventListener('click',()=>setMenuOpen(toggle.getAttribute('aria-expanded')!=='true'));
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenuOpen(false)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){toggle.click();toggle.focus()}});
}

function addStructuredData() {
  const data={"@context":"https://schema.org","@type":"FoodEstablishment","name":"Spicy Side Chic","description":"Ghanaian-inspired Afro-fusion street food in Manchester.","image":new URL(LOGO,location.href).href,"address":{"@type":"PostalAddress","addressLocality":"Manchester","addressCountry":"GB"},"sameAs":[INSTAGRAM],"servesCuisine":["Ghanaian","Afro-fusion"],"hasMenu":new URL('./menu.html',location.href).href};
  const script=document.createElement('script');script.type='application/ld+json';script.textContent=JSON.stringify(data);document.head.append(script);
}

function spiceButtons(levels) {
  const host=document.querySelector('#spice-selector');if(!host)return;
  host.innerHTML=levels.map(({level,name,heat})=>`<button type="button" data-level="${level}" aria-pressed="false"><strong>${name}</strong><span aria-label="${level} chilli${level>1?'es':''}">${heat}</span></button>`).join('');
  host.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{host.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));const item=levels.find(x=>x.level===Number(button.dataset.level));document.querySelector('#spice-response').textContent=`${item.name} — ${item.level} chilli${item.level>1?'es':''} for Indomie.`}));
}

function renderHome(menu) {
  const featured=[['kenkey-loaded','kenkey-loaded.jpg','Kenkey with tsofi, fish, shrimps and sausages'],['loaded-checks','loaded-checks.jpg','Ghanaian fried rice with kelewele and chicken wings'],['labadi-vibes','labadi-vibes.jpg','A platter of kelewele, yam, tsofi, wings, vegetables and sausages'],['yam-tsofi','yam-tsofi.jpg','Crispy fried yam served with tsofi']];
  const items=menu.categories.flatMap(cat=>cat.items);
  document.querySelector('#featured-grid').innerHTML=featured.map(([id,image,alt])=>{const item=items.find(x=>x.id===id);return `<a class="feature-card" href="./menu.html#${id}"><div class="feature-art"><img src="./assets/food/${image}" alt="${alt}" loading="lazy" decoding="async"></div><div class="feature-meta"><h3>${item.name}</h3><strong>£${item.price}</strong></div><p>${item.description}</p></a>`}).join('');
  document.querySelector('#category-preview').innerHTML=menu.categories.map(c=>`<a href="./menu.html#${c.id}" data-category="${c.id}"><strong>${c.name}</strong></a>`).join('');
  spiceButtons(menu.spiceLevels);
}

function renderMenu(menu) {
  document.querySelector('#menu-nav').innerHTML=menu.categories.map(c=>`<a href="#${c.id}" data-category="${c.id}">${c.id==='check-check'?'<span class="category-check-label">Check Check<br class="category-mobile-break"> Combos</span>':c.name}</a>`).join('');
  document.querySelector('#full-menu').innerHTML=menu.categories.map(c=>`<section class="menu-category" id="${c.id}" aria-labelledby="heading-${c.id}"><div class="category-heading"><h2 class="display" id="heading-${c.id}">${c.name}</h2><p>${c.intro}</p></div><div class="dish-list">${c.items.map(i=>`<article class="dish" id="${i.id}"><div><h3>${i.name}</h3><p>${i.description}</p></div><div class="dish-actions"><strong class="dish-price">£${i.price}</strong><div class="ssc-menu-controls" data-order-controls="${i.id}"></div></div></article>`).join('')}</div></section>`).join('');


  const links=document.querySelectorAll('#menu-nav a');
  const setActiveCategory=id=>links.forEach(link=>{
    const active=link.dataset.category===id;
    link.classList.toggle('active',active);
    if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  });
  // Align linked category and dish jumps below both sticky bars. Keep snap
  // points from pulling a linked target away from the position during the jump.
  const scrollToTarget=target=>{
    if(!target)return;
    const header=document.querySelector('#site-header');
    const nav=document.querySelector('.menu-nav-wrap');
    const headerHeight=window.matchMedia('(max-width:760px)').matches?0:header?.getBoundingClientRect().height||0;
    const navHeight=nav?.getBoundingClientRect().height||0;
    document.documentElement.classList.add('menu-linked-jump');
    document.querySelectorAll('.menu-jump-target').forEach(node=>node.classList.remove('menu-jump-target'));
    target.classList.add('menu-jump-target');
    const targetGap=window.matchMedia('(min-width:761px)').matches?32:12;
    const top=target.getBoundingClientRect().top+window.scrollY-headerHeight-navHeight-targetGap;
    window.scrollTo({top:Math.max(0,top),left:0,behavior:'auto'});
    window.removeEventListener('wheel',resumeSnap);
    window.removeEventListener('touchmove',resumeSnap);
    window.removeEventListener('keydown',resumeSnap);
    window.addEventListener('wheel',resumeSnap,{once:true,passive:true});
    window.addEventListener('touchmove',resumeSnap,{once:true,passive:true});
    window.addEventListener('keydown',resumeSnap,{once:true});
  };
  const categoryForTarget=target=>target?.classList.contains('menu-category')?target:target?.closest('.menu-category');
  const categorySections=[...document.querySelectorAll('#full-menu .menu-category')];
  let activeFrame=0;
  const updateActiveCategory=()=>{
    activeFrame=0;
    const bar=document.querySelector('.menu-nav-wrap');
    const header=document.querySelector('#site-header');
    if(!bar||!header||!categorySections.length)return;
    const barRect=bar.getBoundingClientRect();
    const headerBottom=window.matchMedia('(max-width:760px)').matches?0:header.getBoundingClientRect().bottom;
    if(barRect.top>headerBottom+2){setActiveCategory('');return;}
    const marker=Math.max(barRect.bottom+24,window.innerHeight*.46);
    let current=categorySections.find(section=>{
      const rect=section.getBoundingClientRect();
      return rect.top<=marker&&rect.bottom>marker;
    });
    if(!current){
      const passed=categorySections.filter(section=>section.getBoundingClientRect().top<=marker);
      current=passed[passed.length-1]||categorySections[0];
    }
    setActiveCategory(current.id);
  };
  const scheduleActiveCategory=()=>{
    if(!activeFrame)activeFrame=requestAnimationFrame(updateActiveCategory);
  };
  window.addEventListener('scroll',scheduleActiveCategory,{passive:true});
  window.addEventListener('resize',scheduleActiveCategory);
  scheduleActiveCategory();
  links.forEach(link=>link.addEventListener('click',event=>{
    event.preventDefault();
    const id=link.dataset.category;
    history.pushState(null,'',`#${encodeURIComponent(id)}`);
    const target=document.getElementById(id);
    const category=categoryForTarget(target);
    setActiveCategory(category?.id||id);
    scrollToTarget(target);
  }));
  const restoreMenuHash=()=>{
    let id='';
    try{id=decodeURIComponent(location.hash.slice(1))}catch{}
    if(!id)return;
    const target=document.getElementById(id);
    const category=categoryForTarget(target);
    setActiveCategory(category?.id||id);
    scrollToTarget(target);
  };
  if(location.hash)requestAnimationFrame(()=>requestAnimationFrame(restoreMenuHash));
  window.addEventListener('popstate',restoreMenuHash);
  window.addEventListener('pageshow',restoreMenuHash);
  const resumeSnap=()=>{
    document.documentElement.classList.remove('menu-linked-jump');
    document.querySelectorAll('.menu-jump-target').forEach(node=>node.classList.remove('menu-jump-target'));
    window.removeEventListener('wheel',resumeSnap);
    window.removeEventListener('touchmove',resumeSnap);
    window.removeEventListener('keydown',resumeSnap);
  };
}

function applyConfig(){
  const config=window.SSC_CONFIG||{};
  document.querySelectorAll('#service-days, #footer-days').forEach(e=>e.textContent=config.serviceDays||'Friday–Sunday');
  document.querySelectorAll('#service-hours, #footer-hours').forEach(e=>e.textContent=config.serviceHours||'1 PM – 9 PM');
  const extra=document.querySelector('#extra-contact-links');
  const enquiryLinks=[...document.querySelectorAll('#event-whatsapp,#event-whatsapp-secondary,#contact-whatsapp-detail,#recommend-whatsapp')];
  if(config.whatsappNumber){
    const digits=String(config.whatsappNumber).replace(/\D/g,'');
    const message='Hi Spicy Side Chic! 👋\n\nI’d like to ask about a larger order or event.\n\n*Date:* [add date]\n*Approx. guest count:* [add number]\n*Location:* [add location]\n\nCould we discuss what might be possible? Thank you!';
    const href=`https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    enquiryLinks.forEach(link=>{link.href=href;link.target='_blank';link.rel='noopener noreferrer'});
    const recommendation=document.querySelector('#recommend-whatsapp');
    if(recommendation){const recommendationMessage='Hi Spicy Side Chic! 👋\n\nI’m choosing what to order. Could you recommend something for me?\n\nThank you!';recommendation.href=`https://wa.me/${digits}?text=${encodeURIComponent(recommendationMessage)}`}
  }else{
    enquiryLinks.forEach(link=>{link.hidden=true});
    const note=document.querySelector('#event-whatsapp-note');
    if(note)note.textContent='Message us to discuss a larger order or event.';
  }
  if(config.whatsappNumber){
    const method=document.querySelector('#whatsapp-method p');
    if(method)method.textContent='Build your order in the basket';
    const notice=document.querySelector('#whatsapp-notice');
    if(notice)notice.textContent='Your message opens as a draft. Press Send in WhatsApp to place the order.';
  }
  if(config.phoneNumber&&/^\+?[0-9 ()-]+$/.test(config.phoneNumber)){
    const href='tel:'+config.phoneNumber.replace(/[^+0-9]/g,'');
    const link=document.createElement('a');link.href=href;link.textContent=config.phoneNumber;extra.append(link);
    const method=document.querySelector('#phone-method p');if(method)method.replaceChildren(link.cloneNode(true));
  }
}


function initMenuDividerReveal(){
  const divider=document.querySelector('body[data-page="menu"] .menu-nav-wrap');
  if(!divider)return;
  const syncDividerVisibility=()=>{
    const stickyTop=parseFloat(window.getComputedStyle(divider).top)||0;
    const reached=window.scrollY>0&&divider.getBoundingClientRect().top<=stickyTop+1;
    divider.classList.toggle('menu-divider-visible',reached);
  };
  window.addEventListener('scroll',syncDividerVisibility,{passive:true});
  window.addEventListener('resize',syncDividerVisibility);
  syncDividerVisibility();
}

function initScrollTextFade(){
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const selector='main :is(h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,.eyebrow,.button,button,[role="button"]), .menu-nav a, .site-footer :is(h3,p,a)';
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    entry.target.classList.toggle('is-visible',entry.isIntersecting);
  }),{threshold:0.05,rootMargin:'0px 0px -8% 0px'});
  document.documentElement.classList.add('scroll-text-motion');
  const observeText=root=>{
    if(root.nodeType!==Node.ELEMENT_NODE)return;
    if(root.closest('#full-menu,#menu-nav,.menu-nav-wrap'))return;
    if(root.matches(selector)&&!root.classList.contains('scroll-fade')){
      root.classList.add('scroll-fade');
      observer.observe(root);
    }
    root.querySelectorAll(selector).forEach(element=>{
      if(element.closest('#full-menu,#menu-nav,.menu-nav-wrap')||element.classList.contains('scroll-fade'))return;
      element.classList.add('scroll-fade');
      observer.observe(element);
    });
  };
  observeText(document.documentElement);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(observeText)))
    .observe(document.body,{childList:true,subtree:true});
}

function init(){
  mountPageLoader();
  mountShell();
  const header=document.querySelector('#site-header');
  const syncScrolledHeader=()=>header&&header.classList.toggle('is-scrolled',window.scrollY>12);
  syncScrolledHeader();window.addEventListener('scroll',syncScrolledHeader,{passive:true});
  let directionStartY=window.scrollY;
  const syncMobileHeaderDirection=()=>{
    if(!header)return;
    const currentY=window.scrollY;
    if(!window.matchMedia('(max-width:760px)').matches||document.body.classList.contains('menu-open')){
      header.classList.remove('mobile-header-hidden');
      header.inert=false;
      directionStartY=currentY;
      return;
    }
    if(PAGE==='menu'){
      const categories=document.querySelector('.menu-nav-wrap');
      const reachedCategories=categories&&categories.getBoundingClientRect().top<=header.offsetHeight;
      header.classList.toggle('mobile-header-hidden',Boolean(reachedCategories));
      header.inert=Boolean(reachedCategories);
      directionStartY=currentY;
      return;
    }
    if(currentY<=80){
      header.classList.remove('mobile-header-hidden');
      directionStartY=currentY;
      return;
    }
    const delta=currentY-directionStartY;
    if(delta>=8)header.classList.add('mobile-header-hidden');
    else if(delta<=-8)header.classList.remove('mobile-header-hidden');
    if(Math.abs(delta)>=8)directionStartY=currentY;
  };
  window.addEventListener('scroll',syncMobileHeaderDirection,{passive:true});
  window.addEventListener('resize',syncMobileHeaderDirection);
  window.addEventListener('pageshow',syncMobileHeaderDirection);
  syncMobileHeaderDirection();
  addStructuredData();applyConfig();
  if(PAGE==='home'||PAGE==='menu'){
    const menu=window.SSC_MENU;
    if(menu){if(PAGE==='home')renderHome(menu);else renderMenu(menu)}
  }
  if(PAGE==='menu')initMenuDividerReveal();
  initScrollTextFade();
}
init();
