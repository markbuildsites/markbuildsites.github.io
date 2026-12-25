(()=>{
const $=(q,e=document)=>e.querySelector(q), $$=(q,e=document)=>[...e.querySelectorAll(q)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');

/* ---- clips: load when near, play only while they can be seen ---- */
const vids=$$('video[data-clip]');
const load=v=>{ if(!v.src){ v.src=`vid/${v.dataset.clip}.mp4`; v.load(); } };
const wanted=v=>calm.matches?!!v.asked:!v.held;
function sync(v){ const w=wanted(v); v.pp.classList.toggle('off',!w); v.pp.setAttribute('aria-label',(w?'Pause':'Play')+' the clip');
  if(w&&v.on&&!document.hidden){ load(v); v.play().catch(e=>{ if(e.name==='NotAllowedError'){ v.held=true; v.asked=false; sync(v); } }); } else v.pause(); }
const near=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; near.unobserve(e.target); if(!calm.matches) load(e.target); }),{rootMargin:'80% 0px'});
const seen=new IntersectionObserver(es=>es.forEach(e=>{ e.target.on=e.isIntersecting; sync(e.target); }),{threshold:.25});
vids.forEach(v=>{ const b=v.pp=document.createElement('button'); b.type='button'; b.className='pp';
  b.innerHTML='<svg viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="32" fill="#fff" stroke="#111214" stroke-width="2"/><path class="stop" d="M23 20h7v26h-7zM36 20h7v26h-7z" fill="#111214"/><path class="play" d="M26 18.5 48 33 26 47.5z" fill="#111214"/></svg>';
  b.addEventListener('click',()=>{ const w=wanted(v); v.held=w; v.asked=!w; sync(v); }); v.after(b); near.observe(v); seen.observe(v);
  /* the clip shows someone using the site, so people tap its buttons: that opens the real one, where they work */
  const go=v.closest('section')?.querySelector('a.go'); if(go){ const a=document.createElement('a'); a.className='open'; a.href=go.getAttribute('href'); a.target=go.target; a.rel=go.rel; a.tabIndex=-1; a.setAttribute('aria-hidden','true'); v.after(a); } });
document.addEventListener('visibilitychange',()=>vids.forEach(sync)); calm.addEventListener('change',()=>vids.forEach(sync));

/* ---- the painter's room follows the paint in the clip ---- */
const PAINT=[[0,'#56767f',1],[1.24,'#e3bd5b',0],[2.45,'#2f3f4c',1],[3.70,'#d98c72',0],[7.07,'#b9c9c4',0],[9.83,'#56767f',1]];
const band=$('.paint'), coat=$('.coat'), wipe=$('.wipe'), pv=$('video[data-clip=paint]'); let now=0, run=null;
function repaint(i){ if(i===now) return; now=i; const [,c,dark]=PAINT[i]; if(run){ run.cancel(); coat.style.background=wipe.style.background; }
  band.style.setProperty('--on',dark?'#fff':'#10232b'); band.style.setProperty('--off',dark?'#16262b':'#fff');
  if(c===coat.style.background) return; wipe.style.background=c;
  run=wipe.animate([{transform:'translateX(-102%)'},{transform:'none'}],{duration:calm.matches?1:950,easing:'cubic-bezier(.45,.05,.35,1)'}); run.onfinish=()=>{ coat.style.background=c; run=null; }; }
const at=t=>{ let i=0; PAINT.forEach((p,k)=>{ if(t>=p[0]) i=k; }); return i===PAINT.length-1?0:i; };
const watch=()=>{ if(!pv.paused) repaint(at(pv.currentTime)); if(pv.on) (pv.requestVideoFrameCallback?.bind(pv)||requestAnimationFrame)(watch); };
pv.addEventListener('play',watch);

/* ---- the boat turns with the scroll ---- */
const turn=$('.turn'), cv=$('canvas',turn), g=cv.getContext('2d'), A=25, B=36, F=[]; let shown=-1;
const pick=()=>{ const r=turn.getBoundingClientRect(), k=Math.min(1,Math.max(0,(innerHeight-r.top)/(innerHeight+r.height))); return calm.matches?33:Math.round(A+(B-A)*k); };
function boat(){ let i=pick(); while(i>A&&!F[i]) i--; if(!F[i]) i=F.findIndex(Boolean); if(i<0||i===shown) return; shown=i; g.clearRect(0,0,cv.width,cv.height); g.drawImage(F[i],0,0,cv.width,cv.height); }
new IntersectionObserver((e,o)=>{ if(!e.some(x=>x.isIntersecting)) return; o.disconnect(); const s=innerWidth<900?'p/':''; const L=[33,...Array.from({length:B-A+1},(_,i)=>A+i).filter(i=>i!==33)]; const one=i=>{ const im=new Image(); im.src=`boat/${s}b${String(i%36).padStart(2,'0')}.webp`; return im.decode().then(()=>{ F[i]=im; shown=-1; boat(); }).catch(()=>{}); }; one(33).then(()=>calm.matches||Promise.all(L.slice(1).map(one))); },{rootMargin:'100% 0px'}).observe(turn);
let tick=0; addEventListener('scroll',()=>{ if(!tick) tick=requestAnimationFrame(()=>{ tick=0; boat(); }); },{passive:true});
})();
