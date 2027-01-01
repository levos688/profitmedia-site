(function(){
'use strict';
const root=document.documentElement;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
{{network}}
const $=s=>document.querySelector(s);
$('#themeToggle').addEventListener('click',()=>{
  const next=isDark()?'light':'dark';
  root.setAttribute('data-theme',next);
  $('meta[name=theme-color]').setAttribute('content',next==='light'?'#FFFFFF':'#070E1D');
  try{localStorage.setItem('pm-theme',next)}catch(e){}
});
document.querySelectorAll('.faq-trigger').forEach(b=>b.addEventListener('click',()=>{
  b.setAttribute('aria-expanded',String(b.parentElement.classList.toggle('is-open')));
}));

if('IntersectionObserver' in window&&!reduceMotion){
  root.classList.add('js-ready');
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
}

// What silence costs: only the visitor's own numbers.
const COVER={{cover}},MONTHLY=350*1.18,money=v=>v.toLocaleString('en-US')+'\u00a0₪';
const lost=$('#cLost'),worth=$('#cWorth');
function calc(){
  const a=+lost.value,b=+worth.value,need=Math.ceil(MONTHLY/b);
  [lost,worth].forEach(r=>r.style.setProperty('--pct',(r.value-r.min)/(r.max-r.min)*100+'%'));
  $('#cLostOut').textContent=a;$('#cWorthOut').textContent=money(b);
  $('#cMonth').textContent=money(a*b);$('#cYear').textContent=money(a*b*12);
  $('#cCover').textContent=(COVER[need]||COVER.n).replace('{n}',need);
}
lost.addEventListener('input',calc);worth.addEventListener('input',calc);calc();

/* Where the visitor came from. The short code in the first message ties the chat to this click (pm-crm attribution.ts, page 9). */
const here=new URL(location.href);
if(!here.searchParams.get('utm_source')){
  let ref=null;try{ref=new URL(document.referrer)}catch(e){}
  const host=ref?ref.hostname.replace(/^www\./,''):'';
  const known=[[/(^|\.)google\./,'google'],[/(^|\.)bing\.com$/,'bing'],[/chatgpt\.com$|openai\.com$/,'chatgpt'],[/perplexity\.ai$/,'perplexity'],[/copilot\.microsoft\.com$/,'copilot'],[/gemini\.google\.com$/,'gemini'],[/tiktok\.com$/,'tiktok'],[/instagram\.com$/,'instagram'],[/facebook\.com$/,'facebook'],[/youtube\.com$|youtu\.be$/,'youtube']];
  let source='';
  if(host==='profitmedia.co.il')source=/\/blog\//.test(ref.pathname)?'blog':'site';
  else if(host)source=(host==='gemini.google.com'&&'gemini')||(known.find(k=>k[0].test(host))||[0,host])[1];
  if(source){here.searchParams.set('utm_source',source);here.searchParams.set('utm_medium','referral')}
}
let code='',sent=false;
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a[href*="wa.me/972552546445"]');
  if(!a)return;
  if(!code)code='9-'+(Math.random().toString(36).slice(2,6)+'0000').slice(0,4).toUpperCase();
  const u=new URL(a.href),text=u.searchParams.get('text').replace(/ \([^)]*\)$/,'');
  a.href='https://wa.me/972552546445?text='+encodeURIComponent(text+' ({{code}}: '+code+')');
  if(!sent&&navigator.sendBeacon&&here.hostname.endsWith('profitmedia.co.il'))sent=navigator.sendBeacon('https://crm.profitmedia.co.il/api/public/wa-click',JSON.stringify({code:code,url:here.href}));
},true);
})();
